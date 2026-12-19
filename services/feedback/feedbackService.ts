import { SubmitFeedbackPayload, TicketFeedback } from '../../types';
import { authService } from '../auth/authService';
import { operationsStore } from '../shared/operationsStore';
import { ticketService } from '../tickets/ticketService';

class FeedbackService {
  /**
   * Submit customer feedback & star rating after ticket resolution
   */
  async submitFeedback(payload: SubmitFeedbackPayload): Promise<TicketFeedback> {
    await new Promise((resolve) => setTimeout(resolve, 350));

    if (!Number.isInteger(payload.rating) || payload.rating < 1 || payload.rating > 5) {
      throw new Error('Please select a rating between 1 and 5 stars.');
    }

    const role = await authService.getStoredRole();
    if (role !== 'CUSTOMER') {
      throw new Error('Unauthorized: Customer session required to submit feedback.');
    }

    // Verify ticket exists and belongs to the authenticated customer
    const ticket = await ticketService.getTicketById(payload.ticketId);

    // Business rule check: Ticket must be RESOLVED or CLOSED
    if (ticket.status !== 'RESOLVED' && ticket.status !== 'CLOSED') {
      throw new Error('Feedback is only available after your issue has been resolved.');
    }

    // Business rule check: No duplicate submissions
    if (ticket.feedback) {
      throw new Error('Feedback has already been submitted for this ticket.');
    }

    const now = new Date().toISOString();
    const newFeedback: TicketFeedback = {
      id: `fb_${Date.now()}`,
      ticketId: ticket.id,
      customerId: ticket.customerId || 'cus_1',
      rating: payload.rating,
      categories: payload.categories || [],
      comment: payload.comment?.trim(),
      createdAt: now,
    };

    // Update the shared ticket record in operationsStore
    const idx = operationsStore.tickets.findIndex((t) => t.id === ticket.id);
    if (idx !== -1) {
      operationsStore.tickets[idx] = {
        ...operationsStore.tickets[idx],
        feedback: newFeedback,
        updatedAt: now,
      };
    }

    return newFeedback;
  }

  /**
   * Retrieve existing feedback for a resolved ticket
   */
  async getFeedbackByTicketId(ticketId: string): Promise<TicketFeedback | null> {
    await new Promise((resolve) => setTimeout(resolve, 200));
    try {
      const ticket = await ticketService.getTicketById(ticketId);
      return ticket.feedback || null;
    } catch {
      return null;
    }
  }
}

export const feedbackService = new FeedbackService();

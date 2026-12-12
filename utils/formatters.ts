import { TicketCategory, TicketStatus } from '../types/ticket';
import { LeadStatus, TechnicianAvailability, TicketPriority } from '../types/admin';
import { colors } from '../constants/colors';

/**
 * Format ISO date string into readable format (e.g. "Oct 12, 2026")
 */
export const formatDate = (dateString?: string): string => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
};

/**
 * Format ISO date string into date & time format (e.g. "Oct 12, 2026 at 2:30 PM")
 */
export const formatDateTime = (dateString?: string): string => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return dateString;
  }
};

/**
 * Format relative time (e.g., "just now", "2 hours ago")
 */
export const formatRelativeTime = (dateString?: string): string => {
  if (!dateString) return '—';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    
    const diffInSeconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} days ago`;
    
    return formatDate(dateString);
  } catch {
    return dateString;
  }
};

/**
 * Map ticket and service status enum to human-readable title
 */
export const getTicketStatusLabel = (status: TicketStatus | string): string => {
  switch (status) {
    case 'RAISED':
      return 'Raised';
    case 'ASSIGNED':
      return 'Assigned';
    case 'IN_PROGRESS':
      return 'In Progress';
    case 'AWAITING_ADMIN_REVIEW':
      return 'Awaiting Review';
    case 'RESOLVED':
      return 'Resolved';
    case 'CLOSED':
      return 'Closed';
    case 'ACTIVE':
      return 'Active';
    case 'UNDER_MAINTENANCE':
      return 'Maintenance';
    case 'INACTIVE':
      return 'Inactive';
    case 'PENDING_INSPECTION':
      return 'Pending Inspection';
    default:
      return String(status).replace(/_/g, ' ');
  }
};

/**
 * Get ticket and service status color styling tokens
 */
export const getTicketStatusTheme = (status: TicketStatus | string) => {
  switch (status) {
    case 'RAISED':
      return colors.status.raised;
    case 'ASSIGNED':
      return colors.status.assigned;
    case 'IN_PROGRESS':
    case 'UNDER_MAINTENANCE':
      return colors.status.inProgress;
    case 'AWAITING_ADMIN_REVIEW':
      return {
        bg: '#F4F3FF',
        text: '#5925DC',
        border: '#D9D6FE',
        dot: '#7A5AF8',
      };
    case 'RESOLVED':
    case 'ACTIVE':
      return colors.status.resolved;
    case 'CLOSED':
    case 'INACTIVE':
      return colors.status.closed;
    case 'PENDING_INSPECTION':
      return colors.status.raised;
    default:
      return colors.status.closed;
  }
};

/**
 * Map ticket category enum to human-readable label
 */
export const getTicketCategoryLabel = (category: TicketCategory): string => {
  switch (category) {
    case 'INVERTER_FAULT':
      return 'Inverter Fault';
    case 'PANEL_DAMAGE':
      return 'Solar Panel Damage';
    case 'GENERATION_DROP':
      return 'Low Power Generation';
    case 'WIRING_ELECTRICAL':
      return 'Wiring & Electrical';
    case 'PHYSICAL_STRUCTURE':
      return 'Mounting & Structure';
    case 'ROUTINE_MAINTENANCE':
      return 'Routine Maintenance';
    case 'OTHER':
      return 'General Issue';
    default:
      return category;
  }
};

/**
 * Format solar capacity in kW
 */
export const formatCapacity = (kw?: number): string => {
  if (kw === undefined || kw === null) return '0 kW';
  return `${kw.toFixed(1)} kW`;
};

export interface StatusThemeToken {
  label: string;
  bg: string;
  text: string;
  border: string;
  dot: string;
}

const PRIORITY_META: Record<TicketPriority, StatusThemeToken> = {
  URGENT: {
    label: 'Urgent',
    bg: '#FEF3F2',
    text: '#B42318',
    border: '#FECDCA',
    dot: '#D92D20',
  },
  HIGH: {
    label: 'High',
    bg: '#FFF6ED',
    text: '#C4320A',
    border: '#FED7AA',
    dot: '#F97316',
  },
  MEDIUM: {
    label: 'Medium',
    bg: '#FEFDF0',
    text: '#B54708',
    border: '#F9DBAF',
    dot: '#DDA746',
  },
  LOW: {
    label: 'Low',
    bg: '#F2F4F7',
    text: '#344054',
    border: '#D0D5DD',
    dot: '#667085',
  },
};

export const getTicketPriorityMeta = (priority: TicketPriority): StatusThemeToken => {
  return PRIORITY_META[priority] || PRIORITY_META.MEDIUM;
};

const AVAILABILITY_META: Record<TechnicianAvailability, StatusThemeToken> = {
  AVAILABLE: {
    label: 'Available',
    bg: '#ECFDF3',
    text: '#027A48',
    border: '#A6F4C5',
    dot: '#16A34A',
  },
  ON_SITE: {
    label: 'On Site',
    bg: '#EFF8FF',
    text: '#175CD3',
    border: '#B2DDFF',
    dot: '#2563EB',
  },
  BUSY: {
    label: 'Busy',
    bg: '#FEFDF0',
    text: '#B54708',
    border: '#F9DBAF',
    dot: '#DDA746',
  },
  OFF_DUTY: {
    label: 'Off Duty',
    bg: '#F2F4F7',
    text: '#475467',
    border: '#D0D5DD',
    dot: '#98A2B3',
  },
};

export const getTechnicianAvailabilityMeta = (
  availability: TechnicianAvailability
): StatusThemeToken => {
  return AVAILABILITY_META[availability] || AVAILABILITY_META.AVAILABLE;
};

const LEAD_STATUS_META: Record<LeadStatus, StatusThemeToken> = {
  NEW: {
    label: 'New',
    bg: '#EFF8FF',
    text: '#175CD3',
    border: '#B2DDFF',
    dot: '#2563EB',
  },
  CONTACTED: {
    label: 'Contacted',
    bg: '#F4F3FF',
    text: '#5925DC',
    border: '#D9D6FE',
    dot: '#7A5AF8',
  },
  FOLLOW_UP: {
    label: 'Follow-Up',
    bg: '#FFF6ED',
    text: '#C4320A',
    border: '#FED7AA',
    dot: '#F97316',
  },
  QUALIFIED: {
    label: 'Qualified',
    bg: '#E8EEF5',
    text: '#001735',
    border: '#C5D4E6',
    dot: '#0A3769',
  },
  SITE_SURVEY: {
    label: 'Site Survey',
    bg: '#FEFDF0',
    text: '#B54708',
    border: '#F9DBAF',
    dot: '#DDA746',
  },
  QUOTED: {
    label: 'Quoted',
    bg: '#FAF4E3',
    text: '#8A5D1C',
    border: '#F2C66D',
    dot: '#DDA746',
  },
  CONVERTED: {
    label: 'Converted',
    bg: '#ECFDF3',
    text: '#027A48',
    border: '#A6F4C5',
    dot: '#16A34A',
  },
  LOST: {
    label: 'Lost',
    bg: '#FEF3F2',
    text: '#B42318',
    border: '#FECDCA',
    dot: '#D92D20',
  },
  REJECTED: {
    label: 'Rejected',
    bg: '#F2F4F7',
    text: '#475467',
    border: '#D0D5DD',
    dot: '#667085',
  },
};

export const getLeadStatusMeta = (status: LeadStatus): StatusThemeToken => {
  return LEAD_STATUS_META[status] || LEAD_STATUS_META.NEW;
};

/**
 * Format INR currency in compact readable form (e.g. "₹5.8L" or "₹45,000")
 */
export const formatCurrencyInr = (amount?: number): string => {
  if (amount === undefined || amount === null) return '₹0';
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    return `₹${lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(1)}L`;
  }
  return `₹${amount.toLocaleString('en-IN')}`;
};

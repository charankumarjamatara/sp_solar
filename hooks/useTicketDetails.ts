import { useState, useCallback, useEffect, useRef } from 'react';
import { Ticket } from '../types';
import { ticketService } from '../services/tickets/ticketService';
import { getErrorMessage } from '../utils/errors';

const normalizeTicketIdParam = (raw?: string | string[]): string => {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (!first || typeof first !== 'string') return '';
  try {
    return decodeURIComponent(first).trim();
  } catch {
    return first.trim();
  }
};

export const useTicketDetails = (ticketId?: string | string[]) => {
  const resolvedId = normalizeTicketIdParam(ticketId);
  const initialCached = resolvedId ? ticketService.getCachedTicket(resolvedId) : null;

  const [ticket, setTicket] = useState<Ticket | null>(initialCached);
  // Only block with a loading indicator when there is no cached copy of the ticket yet
  const [isLoading, setIsLoading] = useState<boolean>(
    Boolean(resolvedId) && !initialCached
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(
    resolvedId ? null : 'Invalid or missing service request ID.'
  );
  const requestSeqRef = useRef(0);

  const fetchTicket = useCallback(
    async (isRefresh = false, silent = false) => {
      const currentSeq = ++requestSeqRef.current;

      if (!resolvedId) {
        setTicket(null);
        setIsLoading(false);
        setIsRefreshing(false);
        setError('Invalid or missing service request ID.');
        return;
      }

      if (isRefresh) {
        setIsRefreshing(true);
      } else if (!silent) {
        setIsLoading(true);
      }
      setError(null);

      try {
        const data = await ticketService.getTicketById(resolvedId);
        if (requestSeqRef.current !== currentSeq) return;
        setTicket(data);
      } catch (err) {
        if (requestSeqRef.current !== currentSeq) return;
        setTicket(null);
        setError(getErrorMessage(err, 'Failed to load ticket details'));
      } finally {
        if (requestSeqRef.current === currentSeq) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [resolvedId]
  );

  useEffect(() => {
    const cached = resolvedId ? ticketService.getCachedTicket(resolvedId) : null;
    if (cached) {
      setTicket(cached);
      setIsLoading(false);
      setError(null);
      // Silently verify ownership & refresh latest ticket state without flashing a spinner
      fetchTicket(false, true);
    } else {
      setTicket(null);
      fetchTicket(false, false);
    }
  }, [resolvedId, fetchTicket]);

  const refresh = useCallback(() => fetchTicket(true, false), [fetchTicket]);
  const retry = useCallback(() => fetchTicket(false, false), [fetchTicket]);

  return {
    ticket,
    isLoading,
    isRefreshing,
    error,
    refresh,
    retry,
  };
};

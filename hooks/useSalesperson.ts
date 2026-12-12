import { useCallback, useEffect, useState } from 'react';
import { salespersonService } from '../services/salesperson/salespersonService';
import { CustomerLead } from '../types/admin';
import { SalespersonDashboardSummary } from '../types/salesperson';

/**
 * Reusable hooks for Salesperson panel screens, isolating data handling from UI.
 */
export function useSalespersonDashboard() {
  const [summary, setSummary] = useState<SalespersonDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (showRefreshing = true) => {
    if (showRefreshing) setIsRefreshing(true);
    try {
      const data = await salespersonService.getDashboardSummary();
      setSummary(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    salespersonService
      .getDashboardSummary()
      .then((data) => {
        if (active) {
          setSummary(data);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard');
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { summary, isLoading, isRefreshing, error, refresh };
}

export function useSalespersonLeads() {
  const [leads, setLeads] = useState<CustomerLead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (showRefreshing = true) => {
    if (showRefreshing) setIsRefreshing(true);
    try {
      const data = await salespersonService.getMyLeads();
      setLeads(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leads');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    salespersonService
      .getMyLeads()
      .then((data) => {
        if (active) {
          setLeads(data);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load leads');
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { leads, isLoading, isRefreshing, error, refresh };
}

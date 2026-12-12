import { useCallback, useEffect, useState } from 'react';
import { technicianService } from '../services/technician/technicianService';
import { AdminTicket } from '../types/admin';
import {
  TechnicianDailyReport,
  TechnicianDashboardSummary,
} from '../types/technician';

/**
 * Reusable hooks for Technician panel screens, keeping data fetching isolated from UI.
 */
export function useTechnicianDashboard() {
  const [summary, setSummary] = useState<TechnicianDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (showRefreshing = true) => {
    if (showRefreshing) setIsRefreshing(true);
    try {
      const data = await technicianService.getDashboardSummary();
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
    technicianService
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

export function useTechnicianJobs() {
  const [jobs, setJobs] = useState<AdminTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (showRefreshing = true) => {
    if (showRefreshing) setIsRefreshing(true);
    try {
      const data = await technicianService.getAssignedTickets();
      setJobs(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assigned jobs');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    technicianService
      .getAssignedTickets()
      .then((data) => {
        if (active) {
          setJobs(data);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load assigned jobs');
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { jobs, isLoading, isRefreshing, error, refresh };
}

export function useTechnicianReports() {
  const [reports, setReports] = useState<TechnicianDailyReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (showRefreshing = true) => {
    if (showRefreshing) setIsRefreshing(true);
    try {
      const data = await technicianService.getDailyReports();
      setReports(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load daily reports');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    technicianService
      .getDailyReports()
      .then((data) => {
        if (active) {
          setReports(data);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load daily reports');
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { reports, isLoading, isRefreshing, error, refresh };
}

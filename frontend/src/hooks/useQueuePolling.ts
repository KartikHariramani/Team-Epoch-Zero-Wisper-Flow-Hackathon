import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';
import { QueueStatusResponse, Token, Doctor, ReminderEvent } from '../types';

export interface UseQueuePollingOptions {
  tokenNumber: string | null;
  pollingInterval?: number; // default 3500ms
  enabled?: boolean;
}

export interface UseQueuePollingReturn {
  queueStatus: QueueStatusResponse | null;
  tokensList: Token[];
  doctorsList: Doctor[];
  waitingCount: number;
  calledToken: Token | null;
  pendingReminders: ReminderEvent[];
  isLoading: boolean;
  isError: boolean;
  errorMessage: string | null;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
}

export function useQueuePolling({
  tokenNumber,
  pollingInterval = 3500,
  enabled = true
}: UseQueuePollingOptions): UseQueuePollingReturn {
  const [queueStatus, setQueueStatus] = useState<QueueStatusResponse | null>(null);
  const [tokensList, setTokensList] = useState<Token[]>([]);
  const [doctorsList, setDoctorsList] = useState<Doctor[]>([]);
  const [waitingCount, setWaitingCount] = useState<number>(0);
  const [calledToken, setCalledToken] = useState<Token | null>(null);
  const [pendingReminders, setPendingReminders] = useState<ReminderEvent[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchData = useCallback(async () => {
    if (!enabled) return;

    try {
      // Parallel requests for queue status, complete queue list, and pending reminder notifications
      const [statusRes, listRes, remindersRes] = await Promise.allSettled([
        api.getQueueStatus(tokenNumber),
        api.getQueueList(),
        api.getPendingReminders(tokenNumber)
      ]);

      if (!isMountedRef.current) return;

      if (statusRes.status === 'fulfilled') {
        setQueueStatus(statusRes.value);
      }

      if (listRes.status === 'fulfilled') {
        const listData = listRes.value;
        setTokensList(listData.tokens || []);
        setDoctorsList(listData.doctors || []);
        setWaitingCount(listData.waitingCount ?? 0);
        setCalledToken(listData.calledToken || null);
      }

      if (remindersRes.status === 'fulfilled') {
        setPendingReminders(remindersRes.value || []);
      }

      setIsError(false);
      setErrorMessage(null);
      setLastUpdated(new Date());
    } catch (err: any) {
      if (!isMountedRef.current) return;
      setIsError(true);
      setErrorMessage(err?.message || 'Failed to update queue state');
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [tokenNumber, enabled]);

  // Initial fetch and interval timer
  useEffect(() => {
    fetchData();

    if (!enabled || pollingInterval <= 0) return;

    const intervalId = setInterval(() => {
      fetchData();
    }, pollingInterval);

    return () => clearInterval(intervalId);
  }, [fetchData, pollingInterval, enabled]);

  return {
    queueStatus,
    tokensList,
    doctorsList,
    waitingCount,
    calledToken,
    pendingReminders,
    isLoading,
    isError,
    errorMessage,
    lastUpdated,
    refresh: fetchData
  };
}

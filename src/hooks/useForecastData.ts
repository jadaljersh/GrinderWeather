import { useCallback, useEffect, useRef, useState } from 'react';
import { BASE_URL, type ForecastManifest } from '../types/forecast';

interface UseForecastDataResult {
  manifest: ForecastManifest | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  refetch: () => void;
}

function isValidManifest(data: unknown): data is ForecastManifest {
  if (!data || typeof data !== 'object') return false;
  const record = data as Record<string, unknown>;
  if (typeof record.runUpdated !== 'string' || !Array.isArray(record.frames)) {
    return false;
  }
  return record.frames.every(
    (frame) =>
      frame &&
      typeof frame === 'object' &&
      typeof (frame as Record<string, unknown>).step === 'number' &&
      typeof (frame as Record<string, unknown>).label === 'string' &&
      typeof (frame as Record<string, unknown>).temp === 'string' &&
      typeof (frame as Record<string, unknown>).clouds === 'string' &&
      typeof (frame as Record<string, unknown>).wind === 'string' &&
      typeof (frame as Record<string, unknown>).rainfall === 'string',
  );
}

export function useForecastData(): UseForecastDataResult {
  const [manifest, setManifest] = useState<ForecastManifest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasLoadedOnceRef = useRef(false);

  const fetchManifest = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (hasLoadedOnceRef.current) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const response = await fetch(`${BASE_URL}/manifest.json?t=${Date.now()}`, {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Forecast server returned status ${response.status}.`);
      }

      const payload: unknown = await response.json();

      if (!isValidManifest(payload) || payload.frames.length === 0) {
        throw new Error('Forecast manifest did not contain valid model frames.');
      }

      if (!controller.signal.aborted) {
        hasLoadedOnceRef.current = true;
        setManifest(payload);
        setError(null);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to load the latest Las Vegas forecast data.';
      setError(message);
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchManifest();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchManifest]);

  return {
    manifest,
    isLoading,
    isRefreshing,
    error,
    refetch: fetchManifest,
  };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getFrameImageUrl,
  type ForecastFrame,
  type ForecastVariable,
} from '../types/forecast';

interface UseImagePreloaderResult {
  loadedUrls: ReadonlySet<string>;
  failedUrls: ReadonlySet<string>;
  retryVersions: ReadonlyMap<string, number>;
  retryUrl: (url: string) => void;
}

export function useImagePreloader(
  frames: ForecastFrame[],
  selectedVariable: ForecastVariable,
  priorityIndex: number,
): UseImagePreloaderResult {
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const inFlightRef = useRef<Set<string>>(new Set());
  const [loadedUrls, setLoadedUrls] = useState<Set<string>>(() => new Set());
  const [failedUrls, setFailedUrls] = useState<Set<string>>(() => new Set());
  const [retryVersions, setRetryVersions] = useState<Map<string, number>>(
    () => new Map(),
  );
  const priorityIndexRef = useRef(priorityIndex);
  priorityIndexRef.current = priorityIndex;

  const preloadSingleUrl = useCallback((url: string, retryVersion = 0) => {
    const force = retryVersion > 0;
    if (!force && (imageCacheRef.current.has(url) || inFlightRef.current.has(url))) {
      return;
    }

    inFlightRef.current.add(url);

    const img = new Image();
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';

    const markLoaded = () => {
      inFlightRef.current.delete(url);
      imageCacheRef.current.set(url, img);
      setFailedUrls((prev) => {
        if (!prev.has(url)) return prev;
        const next = new Set(prev);
        next.delete(url);
        return next;
      });
      setLoadedUrls((prev) => {
        if (prev.has(url)) return prev;
        const next = new Set(prev);
        next.add(url);
        return next;
      });
    };

    const markFailed = () => {
      inFlightRef.current.delete(url);
      setFailedUrls((prev) => {
        if (prev.has(url)) return prev;
        const next = new Set(prev);
        next.add(url);
        return next;
      });
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(markLoaded).catch(markLoaded);
      } else {
        markLoaded();
      }
    };

    img.onerror = markFailed;
    img.src =
      retryVersion > 0
        ? `${url}${url.includes('?') ? '&' : '?'}retry=${retryVersion}`
        : url;
  }, []);

  useEffect(() => {
    if (frames.length === 0) return;

    const total = frames.length;
    const startIdx = Math.max(0, Math.min(priorityIndexRef.current, total - 1));

    // Preload active frame first, then upcoming hours in playback order
    for (let offset = 0; offset < total; offset++) {
      const frame = frames[(startIdx + offset) % total];
      const url = getFrameImageUrl(frame, selectedVariable);
      preloadSingleUrl(url);
    }
  }, [frames, selectedVariable, preloadSingleUrl]);

  const retryUrl = useCallback(
    (url: string) => {
      imageCacheRef.current.delete(url);
      const nextVersion = Date.now();
      setRetryVersions((prev) => {
        const next = new Map(prev);
        next.set(url, nextVersion);
        return next;
      });
      setFailedUrls((prev) => {
        if (!prev.has(url)) return prev;
        const next = new Set(prev);
        next.delete(url);
        return next;
      });
      preloadSingleUrl(url, nextVersion);
    },
    [preloadSingleUrl],
  );

  return {
    loadedUrls,
    failedUrls,
    retryVersions,
    retryUrl,
  };
}

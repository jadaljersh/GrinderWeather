import { useCallback, useEffect, useMemo, useState } from 'react';
import { ForecastControls } from './components/ForecastControls';
import { ForecastHeader } from './components/ForecastHeader';
import { ForecastMapStage } from './components/ForecastMapStage';
import { ForecastError, ForecastSkeleton } from './components/ForecastStates';
import { useForecastData } from './hooks/useForecastData';
import { useImagePreloader } from './hooks/useImagePreloader';
import {
  BASE_FRAME_INTERVAL_MS,
  type ForecastVariable,
  type PlaybackSpeed,
} from './types/forecast';
import { getInitialFrameIndexForLasVegasNow } from './utils/lasVegasTime';

export default function App() {
  const { manifest, isLoading, isRefreshing, error, refetch } =
    useForecastData();

  const [selectedVariable, setSelectedVariable] =
    useState<ForecastVariable>('temp');
  const [frameSelection, setFrameSelection] = useState<{
    runKey: string | null;
    index: number;
  }>({ runKey: null, index: 0 });
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const frames = manifest?.frames ?? [];
  const totalFrames = frames.length;
  const runKey = manifest
    ? `${manifest.runUpdated}|${manifest.frames.length}`
    : null;

  const initialFrameIndex = useMemo(() => {
    if (!manifest || manifest.frames.length === 0) return 0;
    return getInitialFrameIndexForLasVegasNow(manifest);
  }, [manifest]);

  const currentIndex =
    runKey !== null && frameSelection.runKey === runKey
      ? Math.min(frameSelection.index, Math.max(totalFrames - 1, 0))
      : initialFrameIndex;

  const updateIndex = useCallback(
    (updater: number | ((prevIndex: number) => number)) => {
      if (runKey === null || totalFrames === 0) return;
      setFrameSelection((prev) => {
        const baseIndex =
          prev.runKey === runKey
            ? Math.min(prev.index, totalFrames - 1)
            : initialFrameIndex;
        const nextIndex =
          typeof updater === 'function' ? updater(baseIndex) : updater;
        return { runKey, index: nextIndex };
      });
    },
    [runKey, totalFrames, initialFrameIndex],
  );

  // Background preload all frames for the active variable, starting at the current Vegas hour
  const { loadedUrls, failedUrls, retryVersions, retryUrl } = useImagePreloader(
    frames,
    selectedVariable,
    currentIndex,
  );

  const handlePreviousFrame = useCallback(() => {
    if (totalFrames === 0) return;
    updateIndex((prev) => (prev - 1 + totalFrames) % totalFrames);
  }, [totalFrames, updateIndex]);

  const handleNextFrame = useCallback(() => {
    if (totalFrames === 0) return;
    updateIndex((prev) => (prev + 1) % totalFrames);
  }, [totalFrames, updateIndex]);

  const handleTogglePlay = useCallback(() => {
    if (totalFrames <= 1) return;
    setIsPlaying((prev) => !prev);
  }, [totalFrames]);

  const handleSliderChange = useCallback(
    (nextIndex: number) => {
      setIsPlaying(false);
      updateIndex(nextIndex);
    },
    [updateIndex],
  );

  // Playback animation timer (650ms at 1x, looping back to start)
  useEffect(() => {
    if (!isPlaying || totalFrames <= 1) return;

    const intervalMs = Math.round(BASE_FRAME_INTERVAL_MS / speed);
    const timerId = window.setInterval(() => {
      updateIndex((prev) => (prev + 1) % totalFrames);
    }, intervalMs);

    return () => window.clearInterval(timerId);
  }, [isPlaying, speed, totalFrames, updateIndex]);

  // Keyboard shortcuts: Left/Right arrows step hours; Spacebar toggles Play/Pause
  useEffect(() => {
    if (totalFrames === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName;
      const isEditable =
        tagName === 'SELECT' ||
        tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (isEditable) return;

      if (event.code === 'Space' || event.key === ' ') {
        // Avoid interfering with text inputs
        if (
          tagName === 'INPUT' &&
          (target as HTMLInputElement).type !== 'range'
        ) {
          return;
        }
        event.preventDefault();
        handleTogglePlay();
        return;
      }

      // Let native range slider handle its own arrow stepping when focused
      if (
        tagName === 'INPUT' &&
        (target as HTMLInputElement).type === 'range'
      ) {
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setIsPlaying(false);
        handlePreviousFrame();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        setIsPlaying(false);
        handleNextFrame();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [totalFrames, handleTogglePlay, handlePreviousFrame, handleNextFrame]);

  return (
    <div className="min-h-dvh bg-[#f8fafc] text-slate-900">
      <ForecastHeader
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        onRefresh={refetch}
      />

      <main className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {isLoading && <ForecastSkeleton />}

        {!isLoading && error && !manifest && (
          <ForecastError message={error} onRetry={refetch} />
        )}

        {!isLoading && manifest && frames.length > 0 && (
          <>
            <ForecastMapStage
              frames={frames}
              currentIndex={currentIndex}
              selectedVariable={selectedVariable}
              loadedUrls={loadedUrls}
              failedUrls={failedUrls}
              retryVersions={retryVersions}
              onRetryUrl={retryUrl}
            />

            <ForecastControls
              frames={frames}
              currentIndex={currentIndex}
              selectedVariable={selectedVariable}
              isPlaying={isPlaying}
              speed={speed}
              onVariableChange={setSelectedVariable}
              onIndexChange={handleSliderChange}
              onTogglePlay={handleTogglePlay}
              onPreviousFrame={handlePreviousFrame}
              onNextFrame={handleNextFrame}
              onSpeedChange={setSpeed}
            />
          </>
        )}
      </main>
    </div>
  );
}

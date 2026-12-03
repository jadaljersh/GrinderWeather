import { useEffect, useState } from 'react';
import { ImageOff, RotateCcw } from 'lucide-react';
import {
  getFrameImageUrl,
  getVariableLabel,
  type ForecastFrame,
  type ForecastVariable,
} from '../types/forecast';

interface ForecastMapStageProps {
  frames: ForecastFrame[];
  currentIndex: number;
  selectedVariable: ForecastVariable;
  loadedUrls: ReadonlySet<string>;
  failedUrls: ReadonlySet<string>;
  retryVersions: ReadonlyMap<string, number>;
  onRetryUrl: (url: string) => void;
}

function withRetryParam(
  url: string,
  retryVersions: ReadonlyMap<string, number>,
): string {
  const version = retryVersions.get(url);
  if (!version) return url;
  return `${url}${url.includes('?') ? '&' : '?'}retry=${version}`;
}

export function ForecastMapStage({
  frames,
  currentIndex,
  selectedVariable,
  loadedUrls,
  failedUrls,
  retryVersions,
  onRetryUrl,
}: ForecastMapStageProps) {
  const activeFrame = frames[currentIndex];
  const activeUrl = activeFrame
    ? getFrameImageUrl(activeFrame, selectedVariable)
    : '';
  const activeIsLoaded = activeUrl ? loadedUrls.has(activeUrl) : false;
  const activeHasFailed = activeUrl ? failedUrls.has(activeUrl) : false;

  // Preserve the last successfully displayed image URL so switching variables
  // or stepping to a not-yet-decoded frame never produces a white flash.
  const [lastReadyUrl, setLastReadyUrl] = useState<string | null>(null);

  useEffect(() => {
    if (activeUrl && activeIsLoaded) {
      setLastReadyUrl(activeUrl);
    }
  }, [activeUrl, activeIsLoaded]);

  const variableLabel = getVariableLabel(selectedVariable);
  const showInitialLoader = !lastReadyUrl && !activeIsLoaded && !activeHasFailed;
  const sizingBaseUrl = lastReadyUrl || (activeIsLoaded ? activeUrl : null);

  return (
    <section
      aria-label={`${variableLabel} forecast map`}
      className="relative w-full overflow-hidden rounded-xl border border-slate-200/80 bg-white"
    >
      <div className="relative mx-auto flex min-h-[260px] w-full items-center justify-center bg-white p-2 sm:min-h-[420px] sm:p-4">
        {showInitialLoader && (
          <div
            className="flex aspect-[4/3] max-h-[64vh] w-full flex-col items-center justify-center gap-3 rounded-lg bg-slate-50"
            role="status"
            aria-label="Loading forecast map"
          >
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-[#FFCC01]" />
            <p className="text-sm font-medium text-slate-500">
              Loading {variableLabel.toLowerCase()} map…
            </p>
          </div>
        )}

        {activeHasFailed && (
          <div
            className="z-30 flex aspect-[4/3] max-h-[64vh] w-full flex-col items-center justify-center gap-3 rounded-lg bg-slate-50 px-6 text-center"
            role="alert"
          >
            <ImageOff className="h-7 w-7 text-slate-400" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Unable to load this forecast frame
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {variableLabel} for {activeFrame?.label} could not be retrieved.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRetryUrl(activeUrl)}
              className="mt-1 inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCC01] focus-visible:ring-offset-2"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry Frame
            </button>
          </div>
        )}

        {!activeHasFailed && sizingBaseUrl && (
          <div className="relative w-full">
            {/* Base sizing & variable-switch backdrop image */}
            <img
              src={withRetryParam(sizingBaseUrl, retryVersions)}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className={`mx-auto block h-auto max-h-[68vh] w-full select-none object-contain ${
                lastReadyUrl && !activeIsLoaded
                  ? 'opacity-100'
                  : 'pointer-events-none opacity-0'
              }`}
            />

            {/* Pre-rendered compositor stack for instant zero-flash hour stepping */}
            {frames.map((frame, index) => {
              const url = getFrameImageUrl(frame, selectedVariable);
              const isCurrent = index === currentIndex;
              const isReady = loadedUrls.has(url);

              if (!isReady && !isCurrent) {
                return null;
              }

              return (
                <img
                  key={`${selectedVariable}-${frame.step}-${retryVersions.get(url) ?? 0}`}
                  src={withRetryParam(url, retryVersions)}
                  alt={
                    isCurrent
                      ? `Las Vegas 500m ${variableLabel} forecast for ${frame.label}`
                      : ''
                  }
                  aria-hidden={!isCurrent}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  draggable={false}
                  className={`absolute inset-0 mx-auto h-full w-full select-none object-contain transition-opacity duration-150 ease-out motion-reduce:transition-none ${
                    isCurrent && isReady
                      ? 'z-20 opacity-100'
                      : 'pointer-events-none z-10 opacity-0'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

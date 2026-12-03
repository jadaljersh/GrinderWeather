import { AlertCircle, RotateCcw } from 'lucide-react';

export function ForecastSkeleton() {
  return (
    <div
      className="space-y-4"
      role="status"
      aria-label="Loading Las Vegas 500m forecast"
    >
      {/* Map container skeleton */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-4">
        <div className="aspect-[4/3] max-h-[60vh] w-full animate-pulse rounded-lg bg-slate-100" />
      </div>

      {/* Controls skeleton */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200/80" />
            <div className="h-11 w-full animate-pulse rounded-lg bg-slate-100 sm:w-56" />
          </div>
          <div className="space-y-2 sm:text-right">
            <div className="h-3.5 w-16 animate-pulse rounded bg-slate-200/80 sm:ml-auto" />
            <div className="h-7 w-36 animate-pulse rounded bg-slate-200/80 sm:ml-auto" />
          </div>
        </div>

        <div className="mt-6 h-2 w-full animate-pulse rounded-full bg-slate-100" />

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2">
            <div className="h-11 w-11 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-11 w-28 animate-pulse rounded-lg bg-slate-200/80" />
            <div className="h-11 w-11 animate-pulse rounded-lg bg-slate-100" />
          </div>
          <div className="h-11 w-36 animate-pulse rounded-lg bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

interface ForecastErrorProps {
  message: string;
  onRetry: () => void;
}

export function ForecastError({ message, onRetry }: ForecastErrorProps) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-lg flex-col items-center rounded-xl border border-slate-200/80 bg-white px-6 py-12 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-slate-900">
        Unable to load forecast data
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
        We couldn&apos;t retrieve the latest Las Vegas Valley WRF-ARW model run.
        Check your connection and try again.
      </p>
      <p className="mt-2 font-mono text-xs text-slate-400">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-[#FFCC01] px-5 text-sm font-semibold text-slate-900 transition-colors hover:bg-[#e6b800] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCC01] focus-visible:ring-offset-2"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Try Again
      </button>
    </div>
  );
}

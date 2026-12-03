import { RefreshCw } from 'lucide-react';

interface ForecastHeaderProps {
  runUpdated: string | null;
  isLoading: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function ForecastHeader({
  runUpdated,
  isLoading,
  isRefreshing,
  onRefresh,
}: ForecastHeaderProps) {
  return (
    <header className="w-full border-b border-slate-200/80 bg-[#f8fafc]">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-[#FFCC01] sm:text-3xl [text-wrap:balance]">
            Grinder Weather
          </h1>
          <p className="mt-0.5 text-sm font-semibold text-slate-800 sm:text-base">
            Las Vegas 500m Forecast
          </p>
          <p className="font-mono text-xs text-slate-500">
            WRF-ARW • 500m Grid
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
          {isLoading ? (
            <div
              className="h-4 w-52 animate-pulse rounded bg-slate-200/80"
              aria-label="Loading model run timestamp"
            />
          ) : runUpdated ? (
            <div className="text-left sm:text-right">
              <p className="text-xs text-slate-500">Model Run</p>
              <p className="font-mono text-xs font-medium text-slate-700 tabular-nums sm:text-[13px]">
                {runUpdated}
              </p>
            </div>
          ) : null}

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading || isRefreshing}
            aria-label="Refresh latest forecast run"
            title="Check for latest model run"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCC01] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </header>
  );
}

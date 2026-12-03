import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from 'lucide-react';
import {
  PLAYBACK_SPEEDS,
  VARIABLE_OPTIONS,
  type ForecastFrame,
  type ForecastVariable,
  type PlaybackSpeed,
} from '../types/forecast';

interface ForecastControlsProps {
  frames: ForecastFrame[];
  currentIndex: number;
  selectedVariable: ForecastVariable;
  isPlaying: boolean;
  speed: PlaybackSpeed;
  onVariableChange: (variable: ForecastVariable) => void;
  onIndexChange: (index: number) => void;
  onTogglePlay: () => void;
  onPreviousFrame: () => void;
  onNextFrame: () => void;
  onSpeedChange: (speed: PlaybackSpeed) => void;
}

export function ForecastControls({
  frames,
  currentIndex,
  selectedVariable,
  isPlaying,
  speed,
  onVariableChange,
  onIndexChange,
  onTogglePlay,
  onPreviousFrame,
  onNextFrame,
  onSpeedChange,
}: ForecastControlsProps) {
  const totalFrames = frames.length;
  const maxIndex = Math.max(totalFrames - 1, 0);
  const activeFrame = frames[currentIndex];
  const progressPercent = maxIndex > 0 ? (currentIndex / maxIndex) * 100 : 0;

  const firstFrame = frames[0];
  const middleFrame = frames[Math.floor(maxIndex / 2)];
  const lastFrame = frames[maxIndex];

  return (
    <section
      aria-label="Forecast controls"
      className="mt-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5"
    >
      {/* Row 1: Variable Switcher Dropdown (just below image) + Prominent Forecast Time */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:w-56">
          <label
            htmlFor="forecast-variable-select"
            className="block text-xs font-medium text-slate-500"
          >
            Forecast Variable
          </label>
          <div className="relative mt-1.5">
            <select
              id="forecast-variable-select"
              value={selectedVariable}
              onChange={(event) =>
                onVariableChange(event.target.value as ForecastVariable)
              }
              className="h-11 w-full cursor-pointer appearance-none rounded-lg border border-slate-300 bg-white py-2 pl-3.5 pr-10 text-sm font-medium text-slate-900 transition-colors hover:border-slate-400 focus-visible:border-[#FFCC01] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCC01]/30"
            >
              {VARIABLE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="flex items-baseline justify-between gap-3 sm:block sm:text-right">
          <p className="text-xs font-medium text-slate-500 sm:mb-0.5">
            Valid Time
          </p>
          <div className="flex items-baseline gap-2.5 sm:justify-end">
            <p className="text-xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-2xl">
              {activeFrame?.label ?? '—'}
            </p>
            <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
              {currentIndex + 1} / {totalFrames}
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: Interactive Timeline Slider */}
      <div className="mt-5">
        <div className="relative flex items-center">
          {/* Background & Active Progress Track */}
          <div
            className="pointer-events-none absolute inset-x-0 h-1.5 overflow-hidden rounded-full bg-slate-200"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-[#FFCC01] transition-[width] duration-100 ease-out motion-reduce:transition-none"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <input
            type="range"
            min={0}
            max={maxIndex}
            step={1}
            value={currentIndex}
            onChange={(event) => onIndexChange(Number(event.target.value))}
            aria-label="Forecast hour timeline"
            aria-valuemin={1}
            aria-valuemax={totalFrames}
            aria-valuenow={currentIndex + 1}
            aria-valuetext={activeFrame?.label ?? ''}
            className="forecast-slider relative z-10"
          />
        </div>

        {/* Subtle tick indicators */}
        {totalFrames > 1 && (
          <div
            className="mt-0.5 flex items-center justify-between px-2"
            aria-hidden="true"
          >
            {frames.map((frame, index) => {
              const isMajor =
                index === 0 ||
                index === maxIndex ||
                index % 6 === 0;
              const isActive = index === currentIndex;
              return (
                <span
                  key={frame.step}
                  className={`w-px transition-colors ${
                    isActive
                      ? 'h-2.5 bg-[#FFCC01]'
                      : isMajor
                        ? 'h-2 bg-slate-300'
                        : 'h-1 bg-slate-200'
                  }`}
                />
              );
            })}
          </div>
        )}

        {/* Start / Mid / End Time Labels */}
        {totalFrames > 1 && (
          <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[11px] text-slate-500 tabular-nums">
            <span className="truncate">{firstFrame?.label}</span>
            {totalFrames >= 3 && (
              <span className="hidden truncate sm:inline">
                {middleFrame?.label}
              </span>
            )}
            <span className="truncate text-right">{lastFrame?.label}</span>
          </div>
        )}
      </div>

      {/* Row 3: Playback Controls & Speed Toggle */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPreviousFrame}
            aria-label="Previous hour"
            title="Previous hour (Left Arrow)"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCC01] focus-visible:ring-offset-2"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause forecast animation' : 'Play forecast animation'}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className="inline-flex h-11 min-w-[108px] items-center justify-center gap-2 rounded-lg bg-[#FFCC01] px-5 text-sm font-semibold text-slate-900 transition-colors hover:bg-[#e6b800] active:bg-[#d4a900] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCC01] focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNextFrame}
            aria-label="Next hour"
            title="Next hour (Right Arrow)"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCC01] focus-visible:ring-offset-2"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Speed Segmented Control */}
        <div className="flex items-center gap-2.5">
          <span className="hidden text-xs font-medium text-slate-500 sm:inline">
            Speed
          </span>
          <div
            role="group"
            aria-label="Playback speed"
            className="inline-flex items-center rounded-lg bg-slate-100 p-1"
          >
            {PLAYBACK_SPEEDS.map((optionSpeed) => {
              const isActive = speed === optionSpeed;
              return (
                <button
                  key={optionSpeed}
                  type="button"
                  onClick={() => onSpeedChange(optionSpeed)}
                  aria-pressed={isActive}
                  className={`h-9 min-w-[44px] rounded-md px-2.5 font-mono text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFCC01] whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#FFCC01] text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {optionSpeed}x
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subtle desktop keyboard hint */}
      <div className="mt-3 hidden items-center justify-end gap-4 text-xs text-slate-400 sm:flex">
        <span>
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
            Space
          </kbd>{' '}
          Play / Pause
        </span>
        <span>
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
            ←
          </kbd>{' '}
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
            →
          </kbd>{' '}
          Step hour
        </span>
      </div>
    </section>
  );
}

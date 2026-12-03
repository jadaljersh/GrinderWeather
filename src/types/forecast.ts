export const BASE_URL = 'https://pub-0a337a95e9d843ff87f20ae7f7638513.r2.dev';

export type ForecastVariable = 'temp' | 'wind' | 'clouds' | 'rainfall';

export type PlaybackSpeed = 0.5 | 1 | 2;

export interface ForecastFrame {
  step: number;
  label: string;
  temp: string;
  clouds: string;
  wind: string;
  rainfall: string;
}

export interface ForecastManifest {
  runUpdated: string;
  frames: ForecastFrame[];
}

export interface VariableOption {
  value: ForecastVariable;
  label: string;
}

export const VARIABLE_OPTIONS: readonly VariableOption[] = [
  { value: 'temp', label: 'Temperature' },
  { value: 'wind', label: 'Wind' },
  { value: 'clouds', label: 'Cloud Cover' },
  { value: 'rainfall', label: 'Rainfall' },
] as const;

export const PLAYBACK_SPEEDS: readonly PlaybackSpeed[] = [0.5, 1, 2] as const;

export const BASE_FRAME_INTERVAL_MS = 650;

export function getFrameImageUrl(
  frame: ForecastFrame,
  variable: ForecastVariable,
): string {
  return `${BASE_URL}/${frame[variable]}`;
}

export function getVariableLabel(variable: ForecastVariable): string {
  return (
    VARIABLE_OPTIONS.find((option) => option.value === variable)?.label ??
    'Temperature'
  );
}

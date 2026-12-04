import type { ForecastManifest } from '../types/forecast';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const MONTH_MAP: Record<string, number> = {
  january: 0,
  jan: 0,
  february: 1,
  feb: 1,
  march: 2,
  mar: 2,
  april: 3,
  apr: 3,
  may: 4,
  june: 5,
  jun: 5,
  july: 6,
  jul: 6,
  august: 7,
  aug: 7,
  september: 8,
  sep: 8,
  sept: 8,
  october: 9,
  oct: 9,
  november: 10,
  nov: 10,
  december: 11,
  dec: 11,
};

interface WallTimeParts {
  year: number;
  month: number; // 0-indexed (0..11)
  day: number; // 1..31
  hour: number; // 0..23
  minute: number; // 0..59
}

function getLasVegasWallParts(date: Date): WallTimeParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const lookup = (type: Intl.DateTimeFormatPartTypes): number => {
    const raw = parts.find((part) => part.type === type)?.value ?? '0';
    return Number.parseInt(raw, 10);
  };

  return {
    year: lookup('year'),
    month: lookup('month') - 1,
    day: lookup('day'),
    hour: lookup('hour') % 24,
    minute: lookup('minute'),
  };
}

/**
 * Returns the current Las Vegas (America/Los_Angeles) wall-clock time rounded to
 * the nearest hour using half-up rounding at :30 (1:05 -> 1:00, 1:29 -> 1:00, 1:30 -> 2:00).
 */
export function getRoundedLasVegasWallMs(now: Date = new Date()): number {
  const { year, month, day, hour, minute } = getLasVegasWallParts(now);
  const roundedHour = minute >= 30 ? hour + 1 : hour;
  return Date.UTC(year, month, day, roundedHour, 0, 0);
}

function parseTimeOfDay(text: string): { hour: number; minute: number } | null {
  const twelveHourMatch = text.match(
    /\b(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\b/i,
  );
  if (twelveHourMatch) {
    let hour = Number.parseInt(twelveHourMatch[1], 10);
    const minute = twelveHourMatch[2]
      ? Number.parseInt(twelveHourMatch[2], 10)
      : 0;
    const meridiem = twelveHourMatch[3].toUpperCase();

    if (hour < 1 || hour > 12 || minute < 0 || minute > 59) {
      return null;
    }

    if (meridiem === 'AM') {
      hour = hour === 12 ? 0 : hour;
    } else {
      hour = hour === 12 ? 12 : hour + 12;
    }

    return { hour, minute };
  }

  const twentyFourHourMatch = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (twentyFourHourMatch) {
    return {
      hour: Number.parseInt(twentyFourHourMatch[1], 10),
      minute: Number.parseInt(twentyFourHourMatch[2], 10),
    };
  }

  return null;
}

function parseRunUpdatedWallMs(runUpdated: string): number | null {
  // Human-readable format such as "December 2nd, 2026 at 12:00 PM PST"
  const dateMatch = runUpdated.match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,|\s)+(\d{4})\b/i,
  );

  if (dateMatch) {
    const month = MONTH_MAP[dateMatch[1].toLowerCase()];
    const day = Number.parseInt(dateMatch[2], 10);
    const year = Number.parseInt(dateMatch[3], 10);
    const time = parseTimeOfDay(runUpdated) ?? { hour: 0, minute: 0 };

    if (month !== undefined && day >= 1 && day <= 31) {
      return Date.UTC(year, month, day, time.hour, time.minute, 0);
    }
  }

  // Fallback for ISO 8601 timestamps
  if (/\d{4}-\d{2}-\d{2}T/.test(runUpdated)) {
    const parsedDate = new Date(runUpdated);
    if (!Number.isNaN(parsedDate.getTime())) {
      const parts = getLasVegasWallParts(parsedDate);
      return Date.UTC(
        parts.year,
        parts.month,
        parts.day,
        parts.hour,
        parts.minute,
        0,
      );
    }
  }

  return null;
}

function resolveFrameWallTimes(manifest: ForecastManifest): number[] | null {
  const anchorWallMs = parseRunUpdatedWallMs(manifest.runUpdated);
  if (anchorWallMs === null) {
    return null;
  }

  const parsedFrameTimes = manifest.frames.map((frame) =>
    parseTimeOfDay(frame.label),
  );
  if (parsedFrameTimes.some((item) => item === null)) {
    return null;
  }

  const resolved: number[] = [];
  const anchorDate = new Date(anchorWallMs);

  for (let i = 0; i < parsedFrameTimes.length; i++) {
    const time = parsedFrameTimes[i]!;

    if (i === 0) {
      let candidate = Date.UTC(
        anchorDate.getUTCFullYear(),
        anchorDate.getUTCMonth(),
        anchorDate.getUTCDate(),
        time.hour,
        time.minute,
        0,
      );

      // A model run is typically published 0–16 hours after its first forecast hour
      // (or slightly before if runUpdated is the cycle init time). Place frame[0]
      // in the unique 24h window (-18h, +6h] relative to runUpdated.
      while (candidate <= anchorWallMs - 18 * HOUR_MS) {
        candidate += DAY_MS;
      }
      while (candidate > anchorWallMs + 6 * HOUR_MS) {
        candidate -= DAY_MS;
      }

      resolved.push(candidate);
    } else {
      const prevMs = resolved[i - 1];
      const prevDate = new Date(prevMs);
      let candidate = Date.UTC(
        prevDate.getUTCFullYear(),
        prevDate.getUTCMonth(),
        prevDate.getUTCDate(),
        time.hour,
        time.minute,
        0,
      );

      while (candidate <= prevMs) {
        candidate += DAY_MS;
      }

      resolved.push(candidate);
    }
  }

  return resolved;
}

/**
 * Selects the frame index closest to the current Las Vegas (Pacific) time:
 * - Rounds :00-:29 down to the current hour, and :30-:59 up to the next hour.
 * - Clamps to the first frame (0) if earlier than the first available hour.
 * - Clamps to the last frame (length - 1) if later than the last available hour.
 */
export function getInitialFrameIndexForLasVegasNow(
  manifest: ForecastManifest,
  now: Date = new Date(),
): number {
  const totalFrames = manifest.frames.length;
  if (totalFrames <= 1) {
    return 0;
  }

  const targetWallMs = getRoundedLasVegasWallMs(now);
  const frameWallTimes = resolveFrameWallTimes(manifest);

  if (frameWallTimes && frameWallTimes.length === totalFrames) {
    if (targetWallMs <= frameWallTimes[0]) {
      return 0;
    }
    if (targetWallMs >= frameWallTimes[totalFrames - 1]) {
      return totalFrames - 1;
    }

    let bestIndex = 0;
    let bestDiff = Math.abs(frameWallTimes[0] - targetWallMs);

    for (let i = 1; i < totalFrames; i++) {
      const diff = Math.abs(frameWallTimes[i] - targetWallMs);
      if (diff <= bestDiff) {
        bestDiff = diff;
        bestIndex = i;
      }
    }

    return bestIndex;
  }

  // Fallback if runUpdated has an unexpected format: match rounded Las Vegas hour
  const targetHour = new Date(targetWallMs).getUTCHours();
  const matchedIndex = manifest.frames.findIndex((frame) => {
    const parsed = parseTimeOfDay(frame.label);
    return parsed !== null && parsed.hour === targetHour;
  });

  return matchedIndex >= 0 ? matchedIndex : 0;
}

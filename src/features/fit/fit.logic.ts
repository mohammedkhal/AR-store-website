import { normalizeDigits } from '@/lib/digits';
import { TIGHT_FIT_CM } from '@/lib/rules';

/** Spaces outside this range (cm) are typing mistakes, not rooms. */
export const SPACE_MIN_CM = 20;
export const SPACE_MAX_CM = 2000;

export type FitStatus = 'fits' | 'tight' | 'noFit';

export type FitCheck = {
  status: FitStatus;
  /** Free width on each side when the piece is centred; negative when it is too wide. */
  sideGap: number;
  /** Extra width the piece needs, 0 when the width is enough. */
  missingWidth: number;
  /** Extra depth the piece needs; null when no depth was given. */
  missingDepth: number | null;
};

const round = (cm: number) => Math.round(cm * 10) / 10;

/**
 * Will the piece fit the space? Width decides fits / tight / doesn't fit; tight means less than
 * TIGHT_FIT_CM free on each side. A depth, when given, can only turn the answer into "no".
 */
export function checkFit(
  piece: { w: number; d: number },
  space: { w: number; d?: number | undefined },
): FitCheck {
  const sideGap = round((space.w - piece.w) / 2);
  const missingWidth = round(Math.max(0, piece.w - space.w));
  const missingDepth = space.d === undefined ? null : round(Math.max(0, piece.d - space.d));

  const status: FitStatus =
    missingWidth > 0 || (missingDepth ?? 0) > 0
      ? 'noFit'
      : sideGap < TIGHT_FIT_CM
        ? 'tight'
        : 'fits';

  return { status, sideGap, missingWidth, missingDepth };
}

/** Reads a size typed in cm, in Arabic or Latin digits; null when empty or out of range. */
export function parseCm(value: string): number | null {
  const cleaned = normalizeDigits(value)
    .replace(/[٫,]/g, '.')
    .replace(/[^\d.]/g, '');
  if (!cleaned) return null;
  const cm = Number(cleaned);
  return Number.isFinite(cm) && cm >= SPACE_MIN_CM && cm <= SPACE_MAX_CM ? cm : null;
}

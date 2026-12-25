import type { Point } from "@/lib/detectors/types";

/** Gemini gives boxes as [ymin, xmin, ymax, xmax], scaled from 0 to 1000. */
const GEMINI_SCALE = 1000;

const toUnit = (v: number) => Math.min(1, Math.max(0, v / GEMINI_SCALE));

/**
 * Converts a Gemini box to our polygon format (x first, 0 to 1, clockwise from top left).
 * Returns null when the box has no area or is not made of four real numbers.
 */
export function geminiBoxToPolygon(box: readonly number[]): Point[] | null {
  if (box.length !== 4 || !box.every(Number.isFinite)) return null;
  const [y1, x1, y2, x2] = box.map(toUnit);
  const [left, right] = [Math.min(x1, x2), Math.max(x1, x2)];
  const [top, bottom] = [Math.min(y1, y2), Math.max(y1, y2)];
  if (right - left <= 0 || bottom - top <= 0) return null;
  return [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ];
}

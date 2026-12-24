import type { TouchPoint } from "@/lib/types/cook-types";

const SWIPE_DISTANCE = 60;
const SIDEWAYS_RATIO = 2;

// 1 for the next step, -1 for the one before, 0 when it wasn't a clear
// sideways swipe.
export function swipeDirection(start: TouchPoint, end: TouchPoint): number {
  const x = end.x - start.x;
  const y = end.y - start.y;
  if (Math.abs(x) < SWIPE_DISTANCE) return 0;
  if (Math.abs(x) < Math.abs(y) * SIDEWAYS_RATIO) return 0;
  return x < 0 ? 1 : -1;
}

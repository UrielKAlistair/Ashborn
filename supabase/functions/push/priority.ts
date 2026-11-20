// Which pushes go high. A ring due within the push function's HIGH_HORIZON (`rings`, epoch ms) needs a
// high push when the phone neither holds it (`known`, the rings it last reported) nor wakes before it:
// the phone wakes WAKE_LEAD_MS before each ring it holds (RefreshWake.LEAD_MS) and reads the schedule
// again. So a new ring, or one moved earlier, is high; one moved later is caught by the wake before its
// old time; a ring the phone holds that is gone needs no high push, as its wake reads the change.

const WAKE_LEAD_MS = 15 * 60_000;
// A wake this close before a ring is too late to count on: the refresh stays off near a ring, and
// Doze may hold a wake a few minutes
const WAKE_MARGIN_MS = 2 * 60_000;

export function needsHigh(rings: number[], known: number[], now: number) {
  const wakes = known.map((at) => at - WAKE_LEAD_MS).filter((wake) => wake > now);
  return rings.some((at) => !known.includes(at) && !wakes.some((wake) => wake <= at - WAKE_MARGIN_MS));
}

import { expect, test } from "@playwright/test";
import { needsHigh } from "../../supabase/functions/push/priority.ts";

// Which pushes go high: only for a ring the phone neither holds nor wakes before
const NOW = Date.parse("2026-11-20T12:00:00Z");
const minutes = (count: number) => NOW + count * 60_000;

test("a new ring with no wake before it is high", () => {
  expect(needsHigh([minutes(120)], [], NOW)).toBe(true);
});

test("a ring the phone holds is not", () => {
  expect(needsHigh([minutes(120)], [minutes(120)], NOW)).toBe(false);
});

test("a ring moved later is caught by the wake before its old time", () => {
  expect(needsHigh([minutes(180)], [minutes(120)], NOW)).toBe(false);
});

test("a ring moved earlier, before the wake for the next held ring, is high", () => {
  expect(needsHigh([minutes(60), minutes(300)], [minutes(300)], NOW)).toBe(true);
});

test("a new ring after a held ring's wake is not", () => {
  expect(needsHigh([minutes(120), minutes(200)], [minutes(120)], NOW)).toBe(false);
});

test("a wake already past or too close before the ring does not count", () => {
  // The held ring is 10 minutes off, so its wake has passed
  expect(needsHigh([minutes(10), minutes(30)], [minutes(10)], NOW)).toBe(true);
  // The wake comes a minute before the new ring
  expect(needsHigh([minutes(60), minutes(46)], [minutes(60)], NOW)).toBe(true);
});

test("a ring gone from the rows needs no high push", () => {
  expect(needsHigh([], [minutes(120)], NOW)).toBe(false);
});

import { describe, expect, it } from "vitest";
import {
  COOK_SESSION_MAX_AGE_MS,
  parseCookSession,
} from "@/lib/utils/cook-session";

const NOW = 1_800_000_000_000;
const timer = { stepId: "a", label: "step 1", endsAt: NOW - 1000 };

function stored(savedAt: number, step = 2, timers = [timer]) {
  return JSON.stringify({ step, timers, savedAt });
}

describe("parseCookSession", () => {
  it("keeps a timer that ended while the page was away", () => {
    expect(parseCookSession(stored(NOW - 5000), 5, NOW)).toEqual({
      step: 2,
      timers: [timer],
      savedAt: NOW - 5000,
    });
  });

  it("drops a stale session", () => {
    const old = NOW - COOK_SESSION_MAX_AGE_MS - 1;
    expect(parseCookSession(stored(old, 2, []), 5, NOW)).toBeNull();
  });

  it("keeps an old session whose timer still matters", () => {
    const old = NOW - COOK_SESSION_MAX_AGE_MS - 1;
    expect(parseCookSession(stored(old), 5, NOW)?.step).toBe(2);
  });

  it("stays inside a recipe that lost steps", () => {
    expect(parseCookSession(stored(NOW, 9), 3, NOW)?.step).toBe(2);
  });

  it.each([null, "", "nope", "{}", '{"step":"1","timers":[],"savedAt":1}'])(
    "ignores %j",
    (raw) => {
      expect(parseCookSession(raw, 5, NOW)).toBeNull();
    },
  );
});

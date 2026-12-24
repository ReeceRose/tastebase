import { describe, expect, it } from "vitest";
import {
  clearFailedSignIns,
  isSignInLocked,
  recordFailedSignIn,
} from "@/lib/auth/sign-in-throttle";

const START = 1_000_000;

function failTimes(email: string, times: number) {
  for (let attempt = 0; attempt < times; attempt++) {
    recordFailedSignIn(email, START);
  }
}

describe("sign-in throttle", () => {
  it("locks one account after ten wrong passwords, then lets go", () => {
    failTimes("ree@example.com", 9);
    expect(isSignInLocked("ree@example.com", START)).toBe(false);
    failTimes("REE@example.com ", 1);
    expect(isSignInLocked("ree@example.com", START)).toBe(true);
    expect(isSignInLocked("sam@example.com", START)).toBe(false);
    expect(isSignInLocked("ree@example.com", START + 5 * 60_000)).toBe(false);
  });

  it("starts over after a correct password", () => {
    failTimes("kim@example.com", 9);
    clearFailedSignIns("kim@example.com");
    failTimes("kim@example.com", 1);
    expect(isSignInLocked("kim@example.com", START)).toBe(false);
  });
});

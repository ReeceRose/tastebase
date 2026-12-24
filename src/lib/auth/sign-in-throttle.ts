const MAX_FAILURES = 10;
const WINDOW_MS = 5 * 60 * 1000;
const MAX_TRACKED = 1000;

export const SIGN_IN_LOCKED_MESSAGE =
  "Too many wrong passwords. Wait a few minutes and try again.";

interface FailedSignIns {
  count: number;
  since: number;
}

// Counted per account, because the address a request says it comes from can be
// made up when nothing sits in front of Tastebase.
const failures = new Map<string, FailedSignIns>();

function keyFor(email: string | null | undefined): string {
  return String(email ?? "")
    .trim()
    .toLowerCase();
}

function currentFailures(key: string, now: number): FailedSignIns | null {
  const entry = failures.get(key);
  if (!entry) return null;
  if (now - entry.since < WINDOW_MS) return entry;
  failures.delete(key);
  return null;
}

export function isSignInLocked(
  email: string | null | undefined,
  now: number = Date.now(),
): boolean {
  return (currentFailures(keyFor(email), now)?.count ?? 0) >= MAX_FAILURES;
}

export function recordFailedSignIn(
  email: string | null | undefined,
  now: number = Date.now(),
): void {
  const key = keyFor(email);
  const entry = currentFailures(key, now);
  if (entry) {
    entry.count += 1;
    return;
  }
  if (failures.size >= MAX_TRACKED) {
    const [oldest] = failures.keys();
    failures.delete(oldest);
  }
  failures.set(key, { count: 1, since: now });
}

export function clearFailedSignIns(email: string | null | undefined): void {
  failures.delete(keyFor(email));
}

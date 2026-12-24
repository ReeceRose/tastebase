const TIMEOUT_MS = 4000;

// A home server is often out of reach away from home even when the phone is
// online, and following a link then swaps the page for the browser's error.
// Any answer at all means it's there.
export async function serverReachable(): Promise<boolean> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    await fetch("/api/health", {
      cache: "no-store",
      signal: controller.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

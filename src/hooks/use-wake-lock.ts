"use client";

import { useEffect, useState } from "react";
import { WakeLockStatus } from "@/lib/types";

export function useWakeLock(enabled: boolean): WakeLockStatus {
  const [status, setStatus] = useState<WakeLockStatus>(WakeLockStatus.PENDING);

  useEffect(() => {
    if (!enabled) return;
    if (!("wakeLock" in navigator)) {
      setStatus(WakeLockStatus.UNAVAILABLE);
      return;
    }
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const request = async () => {
      try {
        sentinel = await navigator.wakeLock.request("screen");
        if (cancelled) {
          await sentinel.release();
          return;
        }
        setStatus(WakeLockStatus.ON);
        sentinel.addEventListener("release", () => {
          if (cancelled) return;
          setStatus(
            document.visibilityState === "visible"
              ? WakeLockStatus.UNAVAILABLE
              : WakeLockStatus.PENDING,
          );
        });
      } catch {
        if (!cancelled) setStatus(WakeLockStatus.UNAVAILABLE);
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") void request();
    };

    void request();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      void sentinel?.release();
    };
  }, [enabled]);

  return status;
}

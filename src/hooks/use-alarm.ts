"use client";

import { useCallback, useEffect, useRef } from "react";

const REPEAT_MS = 4000;

function chime(context: AudioContext) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.25, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 1.2);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 1.2);
}

// Sounds and buzzes until nothing is ringing. Browsers keep sound off until the
// page has been tapped, so the returned function unlocks it from a tap.
export function useAlarm(ringing: number) {
  const contextRef = useRef<AudioContext | null>(null);

  const unlock = useCallback(() => {
    try {
      contextRef.current ??= new AudioContext();
      contextRef.current.resume().catch(() => null);
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    if (ringing === 0) return;
    const alert = () => {
      unlock();
      const context = contextRef.current;
      if (context?.state === "running") chime(context);
      navigator.vibrate?.([200, 100, 200]);
    };
    alert();
    const interval = window.setInterval(alert, REPEAT_MS);
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [ringing, unlock]);

  useEffect(
    () => () => {
      contextRef.current?.close().catch(() => null);
      contextRef.current = null;
    },
    [],
  );

  return unlock;
}

import { useCallback, useEffect, useState } from "react";

/**
 * Seconds left on a countdown, and a way to start it. Counts against the clock
 * rather than by ticks, so it's still right when a hidden cached route (whose
 * effects pause) or a throttled background tab comes back.
 */
export function useCountdown() {
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(0);
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => {
    if (seconds <= 0) return;
    // Wake when the shown number next changes, or at once if it's out of date.
    const delay = Math.max(0, deadline - (seconds - 1) * 1000 - Date.now());
    const timer = setTimeout(() => setNow(Date.now()), delay);
    return () => clearTimeout(timer);
  }, [deadline, now, seconds]);
  const start = useCallback((seconds: number) => {
    const at = Date.now();
    setNow(at);
    setDeadline(at + seconds * 1000);
  }, []);
  return [seconds, start] as const;
}

/** 42 → "42s", 312 → "5:12". */
export function formatCountdown(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  const rest = seconds % 60;
  return `${Math.floor(seconds / 60)}:${String(rest).padStart(2, "0")}`;
}

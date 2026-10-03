"use client";

import { useEffect, useState } from "react";

/** Ticks down to `deadline` every second. Purely a display concern — the server is
 * the one that actually enforces the deadline (CLAUDE.md section 7). */
export function useCountdown(deadline: string | null): number {
  const [remainingMs, setRemainingMs] = useState(() => (deadline ? new Date(deadline).getTime() - Date.now() : 0));

  useEffect(() => {
    if (!deadline) return;
    const target = new Date(deadline).getTime();
    const tick = () => setRemainingMs(Math.max(0, target - Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [deadline]);

  return remainingMs;
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

"use client";

// Whether a live page should be working at full speed. See lib/polling.ts.

import { useEffect, useState } from "react";
import { IDLE_POLL_MS, LIVE_POLL_MS, isAttended, sessionIsOn } from "@/lib/polling";

const CHECK_MS = 30_000;
const SIGNS_OF_LIFE = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;

/**
 * True while someone is at this tab, while the given session is on, or while
 * `active` says there is something to watch. Touching the page, or coming back
 * to the tab, wakes it at once.
 */
export function useAwake(
  active: boolean,
  session?: { date: string; startTime: string; endTime: string }
): boolean {
  const [clock, setClock] = useState(true);
  const date = session?.date;
  const startTime = session?.startTime;
  const endTime = session?.endTime;

  useEffect(() => {
    let last = Date.now();
    const onLife = () => {
      last = Date.now();
      setClock(true);
    };
    const onVisibility = () => {
      if (!document.hidden) onLife();
    };
    const check = window.setInterval(() => {
      const now = Date.now();
      const on =
        date !== undefined && startTime !== undefined && endTime !== undefined
          ? sessionIsOn({ date, startTime, endTime }, now)
          : false;
      setClock(on || isAttended(now, last));
    }, CHECK_MS);
    for (const e of SIGNS_OF_LIFE) window.addEventListener(e, onLife, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(check);
      for (const e of SIGNS_OF_LIFE) window.removeEventListener(e, onLife);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [date, startTime, endTime]);

  return active || clock;
}

/** Polls while the tab is visible: fast when awake, once a minute when not. */
export function usePoll(poll: () => void, awake: boolean, liveMs = LIVE_POLL_MS): void {
  useEffect(() => {
    // Once straight away, so waking up shows current data.
    const first = window.setTimeout(poll, 0);
    const timer = window.setInterval(
      () => {
        if (!document.hidden) poll();
      },
      awake ? liveMs : IDLE_POLL_MS
    );
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [poll, awake, liveMs]);
}

// When the live admin pages poll fast, and when they back off.
//
// Dec 2026: the deployment was paused for passing the hosting plan's 1M
// requests / 30 days. One Control Center tab left open overnight made 43,200
// requests a day (two 4-second polls) with nobody there. So: fast while it
// matters, once a minute when it does not.

/** Cadence while someone is watching, a session is on, or a station is active. */
export const LIVE_POLL_MS = 4_000;
/** Cadence for an unattended tab. Also the worst-case delay in noticing that
 * the first station of the day has come up. */
export const IDLE_POLL_MS = 60_000;
/** A tab counts as attended this long after the last click, key or movement. */
export const ATTENDED_MS = 10 * 60_000;
/** Stations report per step, and a step can be long; give them an hour. */
export const STATION_ACTIVE_MS = 60 * 60_000;

const BEFORE_MIN = 60;
const AFTER_MIN = 120;

export interface SessionWindow {
  /** Madison date, "YYYY-MM-DD". */
  date: string;
  /** Madison wall clock, "HH:MM". */
  startTime: string;
  endTime: string;
}

export function isAttended(now: number, lastInteractionAt: number): boolean {
  return now - lastInteractionAt < ATTENDED_MS;
}

/** Whether any station has reported within the last hour, by the server clock. */
export function stationsActive(
  rows: readonly { updatedAt: string }[],
  serverNow: string
): boolean {
  const now = Date.parse(serverNow);
  return rows.some((r) => now - Date.parse(r.updatedAt) < STATION_ACTIVE_MS);
}

/** Minutes on a timeline where Madison wall-clock times compare directly. */
function wallMinutes(date: string, time: string): number {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  return Date.UTC(y, mo - 1, d, h, mi) / 60_000;
}

const MADISON = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Chicago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** From an hour before a session starts to two hours after it ends. */
export function sessionIsOn(session: SessionWindow, now: number): boolean {
  const p = Object.fromEntries(MADISON.formatToParts(now).map((x) => [x.type, x.value]));
  const here = wallMinutes(`${p.year}-${p.month}-${p.day}`, `${p.hour}:${p.minute}`);
  return (
    here >= wallMinutes(session.date, session.startTime) - BEFORE_MIN &&
    here <= wallMinutes(session.date, session.endTime) + AFTER_MIN
  );
}

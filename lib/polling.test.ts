import { describe, expect, it } from "vitest";
import { ATTENDED_MS, isAttended, sessionIsOn, stationsActive } from "./polling";

describe("isAttended", () => {
  it("lapses ten minutes after the last interaction", () => {
    expect(isAttended(ATTENDED_MS - 1, 0)).toBe(true);
    expect(isAttended(ATTENDED_MS, 0)).toBe(false);
  });
});

describe("stationsActive", () => {
  const now = "2026-12-16T20:00:00Z";
  it("is true while a station has reported within the hour", () => {
    expect(stationsActive([{ updatedAt: "2026-12-16T19:01:00Z" }], now)).toBe(true);
  });
  it("is false for stale rows and for none", () => {
    expect(stationsActive([{ updatedAt: "2026-12-16T18:59:00Z" }], now)).toBe(false);
    expect(stationsActive([], now)).toBe(false);
  });
});

describe("sessionIsOn", () => {
  // Madison is UTC-6 in December, UTC-5 in October.
  const winter = { date: "2026-12-16", startTime: "14:30", endTime: "16:30" };
  const at = (iso: string) => Date.parse(iso);

  it("opens an hour before and closes two hours after, in Madison time", () => {
    expect(sessionIsOn(winter, at("2026-12-16T19:29:00Z"))).toBe(false);
    expect(sessionIsOn(winter, at("2026-12-16T19:30:00Z"))).toBe(true);
    expect(sessionIsOn(winter, at("2026-12-17T00:30:00Z"))).toBe(true);
    expect(sessionIsOn(winter, at("2026-12-17T00:31:00Z"))).toBe(false);
  });
  it("follows daylight saving", () => {
    const autumn = { ...winter, date: "2026-10-14" };
    expect(sessionIsOn(autumn, at("2026-10-14T18:30:00Z"))).toBe(true);
    expect(sessionIsOn(autumn, at("2026-10-14T18:29:00Z"))).toBe(false);
  });
  it("carries past midnight", () => {
    const late = { date: "2026-12-16", startTime: "21:00", endTime: "23:00" };
    expect(sessionIsOn(late, at("2026-12-17T06:30:00Z"))).toBe(true);
  });
});

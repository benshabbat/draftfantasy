import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { playerPhotos } from "@/lib/player/player-photos";

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("תמונות אוטומטיות לשחקנים חדשים", () => {
  it("מזהה שחקן שנוסף אחרי פתיחת האתר, עם בקשה אחת לכל השחקנים", async () => {
    const { automaticPhotos, REFRESH_MS } = await import("@/lib/player/automatic-photos");
    const get = vi.fn().mockResolvedValueOnce(Response.json({})).mockResolvedValueOnce(Response.json({
      900001: { espn: 100, fotmob: 200 },
      900002: { fotmob: 201 },
    }));
    vi.stubGlobal("fetch", get);
    expect(playerPhotos(900001)).toEqual([]);
    expect(await automaticPhotos(900001)).toEqual([]);
    vi.setSystemTime(Date.now() + REFRESH_MS + 1);
    expect(await Promise.all([automaticPhotos(900001), automaticPhotos(900002)])).toEqual([
      [expect.stringContaining("espncdn.com/combiner/i?img=/i/headshots/soccer/players/full/100.png"),
        expect.stringContaining("fotmob.com/image_resources/playerimages/200.png")],
      [expect.stringContaining("fotmob.com/image_resources/playerimages/201.png")],
    ]);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("כשל זמני לא חוסם ניסיון חדש ולא מאפשר טעינת כתובת חיצונית שרירותית", async () => {
    const { automaticPhotos } = await import("@/lib/player/automatic-photos");
    const get = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(Response.json({
      900003: { espn: "123", fotmob: -9, url: "https://example.org" },
      570929: { fotmob: 1630719 },
      900004: { espn: 303 },
    }));
    vi.stubGlobal("fetch", get);
    expect(await automaticPhotos(0)).toEqual([]);
    expect(get).not.toHaveBeenCalled();
    expect(await automaticPhotos(900004)).toEqual([]);
    vi.setSystemTime(Date.now() + 61_000);
    expect(await automaticPhotos(900003)).toEqual([]);
    expect(await automaticPhotos(570929)).toEqual([]); // כבר נוסה ידנית
    expect(await automaticPhotos(900004)).toEqual([expect.stringContaining("/303.png")]);
  });
});

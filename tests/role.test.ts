import { describe, expect, it } from "vitest";
import { compose } from "@/lib/league/compose";
import { demoBundle } from "@/lib/demo/demo";
import { buildMarket } from "@/lib/market/market";
import { roleOf } from "@/lib/player/role";

/** חיובי: פתח, שלילי: נכנס מהספסל */
const of = (...m: number[]) => roleOf({ recent: m.map((x, i) => ({ gw: i + 1, minutes: Math.abs(x), started: x > 0 })) });

describe("האם הוא פותח קבוע", () => {
  it("לפי חמשת האחרונים", () => {
    expect(of(90, 90, 90, 90, 90)).toMatchObject({ id: "regular", detail: "פתח בכל 5 האחרונים" });
    expect(of(90, 62, 90, -25, 90)).toMatchObject({ id: "regular", detail: "פתח ב-4 מ-5 האחרונים" });
    expect(of(0, 90, -20, 90, -5)?.id).toBe("rotation");
    expect(of(83, -1, -10, -19, 0)).toMatchObject({ id: "bench", detail: "פתח ב-1 מ-5 האחרונים, לא שיחק באחרון" });
    expect(of(0, 0, 0, 0, 0)).toMatchObject({ id: "unused", detail: "לא שיחק ב-5 האחרונים" });
    expect(roleOf({ recent: null })).toBeNull();
    expect(of(90, 79)).toBeNull();
  });
  it("מי שלא שיחק שלושה ברצף לא נחשב פותח", () => {
    expect(of(90, 90, 0, 0, 0)).toMatchObject({ id: "unused", detail: "פתח ב-2 מ-5 האחרונים, לא שיחק ב-3 האחרונים" });
  });
  it("מי שחזר ופתח בשלושה ברצף נחשב קבוע, ומי שנעלם לא", () => {
    expect(of(0, 0, 90, 90, 90)).toMatchObject({ id: "regular", detail: "פתח ב-3 האחרונים ברצף" });
    expect(of(90, 90, 90, 0, 0)).toMatchObject({ id: "rotation", detail: "פתח ב-3 מ-5 האחרונים, לא שיחק ב-2 האחרונים" });
  });

  const raw = demoBundle(0);
  const players = (b: typeof raw) => compose(b, { entryId: 716077, now: "2026-12-29T20:36:00Z", extra: [339, 401] }).players;
  it("שחקנים אמיתיים מהמחזורים 13 עד 17", () => {
    const p = players(raw);
    expect(p[339]!.recent!.map((g) => g.minutes)).toEqual([45, 63, 90, 90, 90]);
    expect([339, 366, 399, 401].map((id) => roleOf(p[id]!)!.id)).toEqual(["regular", "regular", "bench", "bench"]);
  });
  it("משחק שנגמר במחזור הנוכחי נכנס, וחי עדיין לא", () => {
    const b = structuredClone(raw);
    b.live.elements["399"]!.stats.starts = 1;
    expect(players(b)[399]!.recent!.at(-1)!.gw).toBe(17);
    const team = b.bootstrap.elements.find((e) => e.id === 399)!.team;
    b.live.fixtures.find((f) => f.team_h === team || f.team_a === team)!.finished_provisional = true;
    expect(players(b)[399]!.recent!).toHaveLength(5);
    expect(players(b)[399]!.recent!.at(-1)).toMatchObject({ gw: 18, started: true });
  });
  it("שחקן חדש בליגה לא נספר כמי שישב בחוץ, ובלי נתונים אין סטטוס", () => {
    const b = structuredClone(raw);
    for (const r of b.recent!) if (r.gw < 17) delete r.players["339"];
    expect(players(b)[339]!.recent).toHaveLength(1);
    expect(players({ ...raw, recent: [] })[339]!.recent).toBeNull();
  });
  it("מי שאיבד את המקום יורד בדירוג", () => {
    const score = (b: typeof raw) => buildMarket(b, 716077).mine.find((m) => m.id === 399)!.score;
    expect(score(raw)).toBeLessThan(score({ ...raw, recent: [] }));
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
import { buildMarket } from "@/lib/market/market";
import { buildRounds, hasRun, lastMove, newMoves } from "@/lib/league/moves";
import { settingsStore } from "@/stores/settings-store";

/** הסבב האמיתי של מחזור 18 */
const raw = demoBundle(0);
const rounds = buildRounds(raw);
const [next, round] = rounds as [typeof rounds[number], typeof rounds[number]];
const [ME, NOAM, ILAY, ROY] = [716077, 716479, 716595, 716636];
const of = (entry: number, result: string) => round.claims.filter((c) => c.entryId === entry && c.result === result);

describe("חילופים ו-waiver", () => {
  it("המחזור הבא ריק עד שהסבב רץ, ובנוכחי כל הבקשות", () => {
    expect(rounds.map((r) => [r.gw, r.claims.length])).toEqual([[19, 0], [18, 38]]);
    expect(hasRun(next, "2026-12-31T18:29:59.000Z")).toBe(false);
    expect(hasRun(next, "2026-12-31T18:30:00.000Z")).toBe(true);
    expect(hasRun(round, "2026-12-01T00:00:00.000Z")).toBe(true);
  });
  it("מה התקבל אצלי, מה נלקח קודם, ומה היה רק גיבוי", () => {
    expect(of(ME, "done").map((c) => [c.outId, c.inId, c.kind])).toEqual([[116, 630, "waiver"], [214, 67, "waiver"], [464, 641, "waiver"], [630, 144, "free"], [401, 224, "free"]]);
    expect(of(ME, "taken").map((c) => [c.inId, c.takenBy])).toEqual([[6, NOAM], [457, ILAY]]);
    expect(of(ME, "spare")).toHaveLength(8);
  });
  it("יריב שביקש שחקן שאני לקחתי", () => {
    expect(of(ROY, "taken").map((c) => [c.inId, c.takenBy])).toEqual([[67, ME]]);
  });
  it("waiver נרשם בשעת הסבב ולא בשעת הבקשה, ושחקן פנוי בשעה שנלקח", () => {
    expect(new Set(round.claims.filter((c) => c.kind === "waiver").map((c) => c.at))).toEqual(new Set(["2026-12-28T18:00:00Z"]));
    expect(of(ME, "done").at(-1)!.at).toBe("2026-12-28T21:22:33Z");
    const claim = buildMarket(raw, ME).updates.find((u) => u.kind === "claim" && u.ownerId === NOAM)!;
    expect(claim.at).toBe("2026-12-28T18:00:00Z");
  });
  it("תשובה לא מוכרת של FPL לא נספרת כחילוף, ובלי סיבה מומצאת", () => {
    const b = structuredClone(raw);
    b.transactions.find((t) => t.id === 28862472)!.result = "x";
    const claims = buildRounds(b).at(-1)!.claims;
    expect(claims[0]).toMatchObject({ inId: 6, result: "other", takenBy: null });
    expect(claims.find((c) => c.entryId === ME && c.inId === 6)!.takenBy).toBeNull();
  });
  it("חדש: מה שפורסם אחרי הביקור האחרון, ובביקור ראשון כלום", () => {
    expect(lastMove(rounds)).toBe(29147764);
    expect(newMoves(rounds, null)).toBe(0);
    expect(newMoves(rounds, 29074201)).toBe(4);
    expect(newMoves(rounds, lastMove(rounds))).toBe(0);
  });
  it("לכל שחקן בסבב יש פרטים להציג", () => {
    const known = new Set(raw.bootstrap.elements.map((e) => e.id));
    expect(round.claims.flatMap((c) => [c.inId, c.outId]).filter((id) => !known.has(id))).toEqual([]);
  });
});

describe("סימון חילופים חדשים", () => {
  afterEach(() => vi.useRealTimers());
  it("נשאר גם אחרי רענון, ומתחלף רק בביקור הבא", () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-31T10:00:00Z") });
    settingsStore.setState({ movesSeen: null, movesBefore: null, movesAt: 0 });
    const visit = (last: number, minutes: number) => {
      vi.advanceTimersByTime(minutes * 60_000);
      settingsStore.getState().markMoves(last);
      const { movesSeen, movesBefore } = settingsStore.getState();
      return [movesSeen, movesBefore];
    };
    expect(visit(10, 0)).toEqual([10, null]);
    expect(visit(20, 60)).toEqual([20, 10]);
    expect(visit(20, 2)).toEqual([20, 10]);
    expect(visit(20, 60)).toEqual([20, 20]);
  });
});

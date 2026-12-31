import { describe, expect, it } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
import { count, fmtAgo, fmtWhen } from "@/lib/format";
import { compose } from "@/lib/league/compose";
import { duelPlayers, lineupsHidden, myDuel, myRivalId } from "@/lib/league/duel";
import { threats } from "@/lib/league/lineup";
import { fullName, hasLeft, isOver, liveStats, namedIn, rivalIn, shownGw } from "@/lib/league/raw";
import { lookOf } from "@/lib/league/strength";
import { meanOf, shareOf, sumOf } from "@/lib/math";
import { isTaker } from "@/lib/player/set-pieces";
import { newestFirst } from "@/lib/time";
import type { Upcoming } from "@/lib/types";

const raw = demoBundle(0);
const live = compose(raw, { entryId: 716077, now: "2026-12-30T10:00:00Z" });

describe("כללים שכל המסכים נשענים עליהם", () => {
  it("העימות שלי: אני בצד a, והיריב ב-b", () => {
    expect(myDuel(live)!.a.isMe).toBe(true);
    expect(myRivalId(live)).toBe(myDuel(live)!.b.entryId);
    expect(duelPlayers(myDuel(live))).toHaveLength(30);
    expect(lineupsHidden(myDuel(live)!)).toBe(false);
  });
  it("בלי עימות או בלי נתונים אין שחקנים ואין יריב", () => {
    expect([myDuel(null), myRivalId({ duels: [] }), duelPlayers(undefined)]).toEqual([undefined, undefined, []]);
  });
  it("היריב במחזור זהה לשני הצדדים", () => {
    const m = raw.league.matches.find((x) => x.event === shownGw(raw.game))!;
    expect(rivalIn(raw.league, m.event, m.league_entry_1)).toBe(m.league_entry_2);
    expect(rivalIn(raw.league, m.event, m.league_entry_2)).toBe(m.league_entry_1);
    expect(rivalIn(raw.league, 99, m.league_entry_1)).toBeNull();
  });
  it("שחקן של FPL: שם, קבוצה ומי שעזב", () => {
    const e = raw.bootstrap.elements[0]!;
    expect(fullName({ first_name: "", second_name: "Raya" })).toBe("Raya");
    expect(namedIn(raw.bootstrap)(e)).toMatchObject({ name: e.web_name, team: raw.bootstrap.teams.find((t) => t.id === e.team)!.short_name });
    expect([hasLeft({ status: "u" }), hasLeft({ status: "i" })]).toEqual([true, false]);
  });
  it("משחק נגמר גם לפני שהניקוד סופי, ונתון חסר הוא אפס", () => {
    expect([isOver({ finished: false, finished_provisional: true }), isOver({ finished: false, finished_provisional: false })]).toEqual([true, false]);
    expect(liveStats({ goals_scored: 2 })).toMatchObject({ goals: 2, assists: 0, minutes: 0 });
  });
});

describe("איך משחק נראה לשחקן", () => {
  const u: Upcoming = { gw: 20, opponent: "LEE", home: true, kickoff: null, easeDef: 0.3, easeAtk: -0.3 };
  it("הקושי לפי העמדה, ומושאל לא משחק נגד הקבוצה שלו", () => {
    expect(lookOf(2, null, u)).toEqual({ level: "easy", note: "בית" });
    expect(lookOf(4, null, { ...u, home: false })).toEqual({ level: "hard", note: "חוץ" });
    expect(lookOf(4, "LEE", u)).toEqual({ level: "barred", note: "לא משחק" });
  });
  it("בועט: מי שבועט עכשיו או השני בתור", () => {
    const duty = (order: number, acting = false) => isTaker({ kind: "corners", order, acting });
    expect([duty(1, true), duty(2), duty(3), duty(3, true)]).toEqual([true, true, false, true]);
  });
  it("ממי להיזהר: לפי הציון, בלי לשנות את ההרכב", () => {
    const xi = [1, 5, 3, 4].map((score, id) => ({ id, type: 3 as const, score }));
    expect(threats(xi).map((p) => p.score)).toEqual([5, 4, 3]);
    expect(xi[0]!.score).toBe(1);
  });
});

describe("מספרים, זמנים ולשון", () => {
  it("סכום, ממוצע וחלק", () => {
    expect([sumOf([1, 2], (x) => x), meanOf([], (x: number) => x), meanOf([1, 2], (x) => x)]).toEqual([3, 0, 1.5]);
    expect([shareOf(30, 10), shareOf(0, 0)]).toEqual([0.75, 0]);
  });
  it("יחיד ורבים", () => {
    expect([count(1, "שער אחד", "שערים"), count(3, "שער אחד", "שערים"), count(0, "שער אחד", "שערים")]).toEqual(["שער אחד", "3 שערים", "0 שערים"]);
    const now = Date.parse("2026-12-31T12:00:00Z");
    expect(["2026-12-31T11:59:00Z", "2026-12-31T10:00:00Z", "2026-12-30T12:00:00Z", "2026-12-29T12:00:00Z"].map((t) => fmtAgo(t, now))).toEqual(["לפני דקה", "לפני שעתיים", "אתמול", "לפני יומיים"]);
  });
  it("יום ושעה לפי השעון בישראל", () => expect(fmtWhen("2027-01-02T12:30:00Z")).toMatch(/2\.1, 14:30$/));
  it("החדש ראשון, ומה שאין לו זמן בסוף", () => {
    const list = [{ at: null }, { at: "2026-12-30" }, { at: "2026-12-31" }];
    expect(list.toSorted(newestFirst).map((x) => x.at)).toEqual(["2026-12-31", "2026-12-30", null]);
  });
});

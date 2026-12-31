import { describe, expect, it } from "vitest";
import { withDecisions, type RawCommentary } from "@/lib/match/decisions";
import { demoBundle } from "@/lib/demo/demo";
import { readTimeline, type RawKeyEvent } from "@/lib/match/timeline";

const teams = [{ id: "360", displayName: "Manchester United" }, { id: "366", displayName: "Sunderland" }, { id: "349", displayName: "AFC Bournemouth" }, { id: "331", displayName: "Brighton & Hove Albion" }];
const say = (sequence: number, value: number, text: string, id = `c${sequence}`): RawCommentary => ({ sequence, text, time: { value, displayValue: `${Math.ceil(value / 60)}'` }, play: { id, wallclock: "2026-12-30T19:55:00Z" } });
const key = (id: string, type: string, value: number): RawKeyEvent => ({ id, type: { type }, text: "", clock: { value, displayValue: "" } });
const conceded = "Penalty conceded by Reinildo Mandava (Sunderland) after a foul in the penalty area.";
const drawn = "Penalty Manchester United. Harry Maguire draws a foul in the penalty area.";
const given = (events: RawKeyEvent[], c: RawCommentary[]) => withDecisions(events, c, teams).filter((e) => e.type.type === "penalty-given");
const names = (e: RawKeyEvent | undefined) => e?.participants?.map((p) => p.athlete.displayName);

describe("מי סחט פנדל ומי גרם לו", () => {
  it("שתי השורות הן פנדל אחד, בכל סדר, והוא נכנס לפני הבעיטה", () => {
    const events = [key("g", "goal", 120), key("p", "penalty---saved", 1500)];
    for (const [a, b] of [[conceded, drawn], [drawn, conceded]] as const) {
      const all = withDecisions(events, [say(5, 120, "Goal!", "g"), say(20, 1380, a), say(21, 1380, b), say(22, 1500, "Penalty saved.", "p")], teams);
      expect(all.map((e) => e.type.type)).toEqual(["goal", "penalty-given", "penalty---saved"]);
      expect(names(all[1])).toEqual(["Reinildo Mandava", "Harry Maguire"]);
      expect(all[1]).toMatchObject({ team: { id: "366" }, clock: { displayValue: "23'" } });
    }
  });
  it("בנגיעת יד אין מי שסחט", () => {
    const [e] = given([], [say(1, 180, "Penalty conceded by Tyler Adams (Bournemouth) with a handball in the penalty area.")]);
    expect(names(e)).toEqual(["Tyler Adams"]);
    expect(e).toMatchObject({ text: "handball", team: { id: "349" } });
  });
  it("שני פנדלים באותו משחק נשארים נפרדים", () => {
    const list = given([], [say(1, 420, drawn), say(2, 420, conceded), say(3, 2940, conceded.replace("Reinildo Mandava (Sunderland)", "Lewis Dunk (Brighton and Hove Albion)")), say(4, 2940, drawn)]);
    expect(list.map((e) => [names(e), e.team!.id])).toEqual([[["Reinildo Mandava", "Harry Maguire"], "366"], [["Lewis Dunk", "Harry Maguire"], "331"]]);
  });
  it("פנדל ש-VAR ביטל לא מוצג, ובדיקה בלי פסיקה לא משנה כלום", () => {
    expect(given([], [say(1, 420, conceded), say(2, 420, drawn), say(3, 540, "VAR Decision: No Penalty Manchester United.")])).toEqual([]);
    expect(given([], [say(1, 420, conceded), say(2, 420, drawn), say(3, 3000, "VAR Decision: No Penalty Sunderland.")])).toHaveLength(1);
    expect(given([], [say(1, 420, "VAR Decision: No Penalty Manchester United.")])).toEqual([]);
  });
});

const review = (sequence: number, value: number, text: string, player: string, team: string, type = "var"): RawCommentary => {
  const c = say(sequence, value, text);
  return { ...c, play: { ...c.play, type: { type }, team: { displayName: team }, participants: [{ athlete: { displayName: player } }] } };
};
const calls = (...c: RawCommentary[]) => withDecisions([], c, teams).map((e) => [e.type.type, names(e)?.[0]]);

describe("החלטות VAR", () => {
  it("שער שנפסל מופיע פעם אחת, גם כש-ESPN כותב אותו פעמיים", () => {
    const off = (n: number, t: number, who: string) => [
      review(n, t, `GOAL OVERTURNED BY VAR: ${who} (Bournemouth) scores but the goal is ruled out after a VAR review.`, who, "AFC Bournemouth"),
      review(n + 1, t + 60, "VAR Decision: No Goal Bournemouth 0-2 Hull City.", who, "AFC Bournemouth"),
    ];
    expect(calls(...off(1, 4860, "Justin Kluivert"), ...off(3, 5220, "Amine Adli"))).toEqual([["var-noGoal", "Justin Kluivert"], ["var-noGoal", "Amine Adli"]]);
  });
  it("כרטיסים ופנדל שלא נפסק", () => {
    expect(calls(
      review(1, 100, "VAR Decision: Card upgraded Thomas Meunier (Sunderland).", "Thomas Meunier", "Sunderland"),
      review(2, 200, "VAR Decision: No Red Card Trai Hume (Sunderland).", "Trai Hume", "Sunderland"),
      review(3, 900, "VAR Decision: No Penalty Manchester United.", "Bryan Mbeumo", "Manchester United"),
    )).toEqual([["var-upgraded", "Thomas Meunier"], ["var-noRed", "Trai Hume"], ["var-noPenalty", "Bryan Mbeumo"]]);
  });
  it("פנדל שנפסק ובוטל הופך להחלטה אחת, אבל פנדל שכבר נבעט נשאר", () => {
    const no = review(9, 560, "VAR Decision: No Penalty Manchester United.", "Harry Maguire", "Manchester United");
    expect(calls(say(1, 420, conceded), say(2, 420, drawn), no)).toEqual([["var-penaltyOff", "Harry Maguire"]]);
    expect(calls(say(1, 420, conceded), say(2, 420, drawn), review(3, 480, "Penalty saved.", "Bruno Fernandes", "Manchester United", "penalty---saved"), no))
      .toEqual([["penalty-given", "Reinildo Mandava"], ["var-noPenalty", "Harry Maguire"]]);
  });
  it("אישור שער ופסיקת פנדל לא מוסיפים שורה, והפנדל מסומן", () => {
    const list = withDecisions([], [say(1, 420, conceded), say(2, 420, drawn), review(3, 500, "VAR Decision: Penalty Manchester United.", "Harry Maguire", "Manchester United"),
      review(4, 900, "VAR Decision: Goal Manchester United 1-0 Sunderland (Marcus Rashford).", "Marcus Rashford", "Manchester United")], teams);
    expect(list.map((e) => [e.type.type, e.text])).toEqual([["penalty-given", "VAR"]]);
  });
  it("באירועים של האתר ההחלטה נשמרת עם השחקן והקבוצה שלו", () => {
    const raw = demoBundle(0), f = raw.live.fixtures.find((x) => x.id === 176)!;
    const e = withDecisions([], [review(1, 100, "VAR Decision: No Goal Hull City 0-0 Leeds United.", "Anton Stach", "Leeds United")], [{ id: "357", displayName: "Leeds United" }]);
    expect(readTimeline(e, f, raw.bootstrap.elements, (t) => (t === f.team_h ? 306 : 357))).toMatchObject([{ kind: "var", call: "noGoal", side: "a", who: { id: 335 }, score: null }]);
  });
});

import { describe, expect, it } from "vitest";
import { withPenalties, type RawCommentary } from "@/lib/penalties";
import type { RawKeyEvent } from "@/lib/timeline";

const teams = [{ id: "360", displayName: "Manchester United" }, { id: "366", displayName: "Sunderland" }, { id: "349", displayName: "AFC Bournemouth" }, { id: "331", displayName: "Brighton & Hove Albion" }];
const say = (sequence: number, value: number, text: string, id = `c${sequence}`): RawCommentary => ({ sequence, text, time: { value, displayValue: `${Math.ceil(value / 60)}'` }, play: { id, wallclock: "2026-12-30T19:55:00Z" } });
const key = (id: string, type: string, value: number): RawKeyEvent => ({ id, type: { type }, text: "", clock: { value, displayValue: "" } });
const conceded = "Penalty conceded by Reinildo Mandava (Sunderland) after a foul in the penalty area.";
const drawn = "Penalty Manchester United. Harry Maguire draws a foul in the penalty area.";
const given = (events: RawKeyEvent[], c: RawCommentary[]) => withPenalties(events, c, teams).filter((e) => e.type.type === "penalty-given");
const names = (e: RawKeyEvent | undefined) => e?.participants?.map((p) => p.athlete.displayName);

describe("מי סחט פנדל ומי גרם לו", () => {
  it("שתי השורות הן פנדל אחד, בכל סדר, והוא נכנס לפני הבעיטה", () => {
    const events = [key("g", "goal", 120), key("p", "penalty---saved", 1500)];
    for (const [a, b] of [[conceded, drawn], [drawn, conceded]] as const) {
      const all = withPenalties(events, [say(5, 120, "Goal!", "g"), say(20, 1380, a), say(21, 1380, b), say(22, 1500, "Penalty saved.", "p")], teams);
      expect(all.map((e) => e.type.type)).toEqual(["goal", "penalty-given", "penalty---saved"]);
      expect(names(all[1])).toEqual(["Reinildo Mandava", "Harry Maguire"]);
      expect(all[1]).toMatchObject({ team: { id: "366" }, text: "foul", clock: { displayValue: "23'" } });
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

/** מה ששואלים שוב ושוב על התשובות של FPL: שמות, מי עזב, מה נגמר ומי היריב. כל כלל כתוב כאן פעם אחת. */
import type { RawBootstrap, RawElement, RawFixture, RawGame, RawLeague, RawStats } from "@/lib/types";

/** הקיצור של כל קבוצה, לפי המספר שלה */
export const shortNames = (b: Pick<RawBootstrap, "teams">) => new Map(b.teams.map((t) => [t.id, t.short_name]));
export const fullName = (e: Pick<RawElement, "first_name" | "second_name">) => `${e.first_name} ${e.second_name}`.trim();
/** איך מזהים שחקן ברשימת המעברים: השם באתר, השם המלא והקבוצה */
export function namedIn(b: Pick<RawBootstrap, "teams">) {
  const short = shortNames(b);
  return (e: RawElement) => ({ name: e.web_name, fullName: fullName(e), team: short.get(e.team) ?? "" });
}
/** כבר לא בליגה האנגלית */
export const hasLeft = (e: Pick<RawElement, "status">) => e.status === "u";

export const SIDES = ["h", "a"] as const;
export type MatchSide = (typeof SIDES)[number];
type Teams = Pick<RawFixture, "team_h" | "team_a">;
export const teamAt = (f: Teams, side: MatchSide) => (side === "h" ? f.team_h : f.team_a);
/** המשחק נגמר, גם אם הניקוד עוד לא סופי */
export const isOver = (f: Pick<RawFixture, "finished" | "finished_provisional">) => f.finished || f.finished_provisional;

/** המחזור שעל המסך: הנוכחי, ולפני תחילת העונה הראשון */
export const shownGw = (g: RawGame) => g.current_event ?? g.next_event ?? 1;

/** מי היריב של מנג'ר במחזור, לפי המספר שלו בליגה (league_entry). null: אין עימות. */
export function rivalIn(league: Pick<RawLeague, "matches">, gw: number | null, me: number | undefined): number | null {
  const m = league.matches.find((x) => x.event === gw && (x.league_entry_1 === me || x.league_entry_2 === me));
  return m ? (m.league_entry_1 === me ? m.league_entry_2 : m.league_entry_1) : null;
}

/** המספרים של שחקן במחזור אחד, בשמות שלנו */
export const liveStats = (s: Partial<RawStats>) => ({
  minutes: s.minutes ?? 0, points: s.total_points ?? 0, goals: s.goals_scored ?? 0, assists: s.assists ?? 0,
  cleanSheet: s.clean_sheets ?? 0, bonus: s.bonus ?? 0, saves: s.saves ?? 0, yellow: s.yellow_cards ?? 0, red: s.red_cards ?? 0,
  ownGoals: s.own_goals ?? 0, penSaved: s.penalties_saved ?? 0, penMissed: s.penalties_missed ?? 0,
  defActions: s.defensive_contribution ?? 0, conceded: s.goals_conceded ?? 0,
});

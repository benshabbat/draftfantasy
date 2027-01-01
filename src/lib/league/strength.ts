import { venue } from "@/lib/format";
import { meanOf, sumOf } from "@/lib/math";
import type { Chances, RawBootstrap, Strength, Upcoming } from "@/lib/types";
import { shortNames } from "./raw";

/** ממוצע 0, סטיית תקן 1 */
function normalize(totals: Record<number, number>): Record<number, number> {
  const v = Object.values(totals);
  const mean = meanOf(v, (x) => x);
  const sd = Math.sqrt(meanOf(v, (x) => (x - mean) ** 2)) || 1;
  return Object.fromEntries(Object.entries(totals).map(([k, x]) => [k, (x - mean) / sd]));
}

/**
 * ב-Draft אין דירוג קושי, אז מודדים כל קבוצה לפי הנקודות שהשחקנים שלה צברו:
 * קישור והתקפה מודדים כמה היא מסוכנת, שוערים והגנה מודדים כמה קשה להבקיע לה.
 */
export function teamStrength(b: RawBootstrap): Strength {
  if (b.strength) return b.strength;
  const attack: Record<number, number> = {};
  const defence: Record<number, number> = {};
  for (const e of b.elements) {
    const m = e.element_type <= 2 ? defence : attack;
    m[e.team] = (m[e.team] ?? 0) + e.total_points;
  }
  return { attack: normalize(attack), defence: normalize(defence) };
}

/** כמה משחקים של קבוצה ממוצעת מוסיפים לכל קבוצה, כדי שכמה משחקים בתחילת העונה לא יטעו */
const STEADY = 3;

/**
 * כמה מצבים כל קבוצה מייצרת וכמה היא נותנת, ב-xG למשחק. שערים תלויים יותר במזל.
 * מה שהיא נותנת רשום אצל השוערים שלה, כי תמיד יש אחד על הדשא.
 */
export function teamChances(b: RawBootstrap): Chances {
  if (b.chances) return b.chances;
  const sums = b.teams.map((t) => {
    const squad = b.elements.filter((e) => e.team === t.id);
    const keepers = squad.filter((e) => e.element_type === 1);
    return { id: t.id, games: sumOf(keepers, (e) => (e.minutes ?? 0) / 90), made: sumOf(squad, (e) => Number(e.expected_goals ?? 0)), given: sumOf(keepers, (e) => Number(e.expected_goals_conceded ?? 0)) };
  });
  const average = sumOf(sums, (t) => t.made) / Math.max(1, sumOf(sums, (t) => t.games)) || 1;
  const perGame = (pick: "made" | "given") => Object.fromEntries(sums.map((t) => [t.id, (t[pick] + STEADY * average) / (t.games + STEADY)]));
  return { made: perGame("made"), given: perGame("given"), average };
}

/** בערך בין 1- ל-1 */
export function easeOf(s: Strength, opponent: number, home: boolean): { easeDef: number; easeAtk: number } {
  const venue = home ? 0.2 : -0.2;
  const round = (n: number) => Math.round(n * 100) / 100;
  return { easeDef: round(venue - 0.35 * (s.attack[opponent] ?? 0)), easeAtk: round(venue - 0.35 * (s.defence[opponent] ?? 0)) };
}

export type Ease = "easy" | "mid" | "hard";
export const easeLevel = (n: number): Ease => (n >= 0.2 ? "easy" : n <= -0.25 ? "hard" : "mid");
/** לשוער ולהגנה קובעת ההתקפה של היריבה, ולקישור ולהתקפה ההגנה שלה */
export const easeFor = (type: number, u: Upcoming) => (type <= 2 ? u.easeDef : u.easeAtk);

/** איך משחק נראה לשחקן: כמה הוא נוח, או שהוא מושאל ולא אמור לשחק נגד הקבוצה שלו */
export const lookOf = (type: number, parent: string | null, u: Upcoming): { level: Ease | "barred"; note: string } =>
  u.opponent === parent ? { level: "barred", note: "לא משחק" } : { level: easeLevel(easeFor(type, u)), note: venue(u.home) };

/** משחק הבא כמו שמציגים אותו, משני מקורות שונים של FPL */
export const upcoming = (s: Strength, short: Map<number, string>, gw: number, opponent: number, home: boolean, kickoff: string | null): Upcoming =>
  ({ gw, opponent: short.get(opponent) ?? "?", home, kickoff, ...easeOf(s, opponent, home) });

/** המשחקים הבאים של כל קבוצה לפי הסדר, עם רמת הקושי */
export function upcomingByTeam(b: RawBootstrap): Record<number, Upcoming[]> {
  const strength = teamStrength(b);
  const short = shortNames(b);
  const out: Record<number, Upcoming[]> = {};
  for (const [event, list] of Object.entries(b.fixtures ?? {}).sort(([x], [y]) => Number(x) - Number(y))) {
    for (const f of list) {
      for (const [team, opponent, home] of [[f.team_h, f.team_a, true], [f.team_a, f.team_h, false]] as const) {
        (out[team] ??= []).push(upcoming(strength, short, Number(event), opponent, home, f.kickoff_time));
      }
    }
  }
  return out;
}

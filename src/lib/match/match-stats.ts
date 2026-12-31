/** הנתונים של שתי הקבוצות במשחק: החזקה, בעיטות, קרנות ועוד. פונקציות טהורות. */
import { SIDES, teamAt } from "@/lib/league/raw";
import { sumOf } from "@/lib/math";
import type { Defence, MatchStat, RawBundle, RawElement, RawFixture, Shooter } from "@/lib/types";
import { ofTeam, type EspnId } from "./espn-teams";
import type { RawRoster, RawRosterPlayer } from "./match-lineup";
import { findPlayer } from "./timeline";

export interface RawTeamStats { team: { id: string }; statistics?: { name: string; displayValue: string }[] }

/** השם ב-ESPN, ומה מוצג. לפי הסדר שבו זה מופיע. */
const NAMES = {
  possessionPct: "החזקת כדור", totalShots: "בעיטות", shotsOnTarget: "בעיטות למסגרת", wonCorners: "קרנות", saves: "הצלות",
  totalTackles: "תיקולים", interceptions: "חטיפות", foulsCommitted: "עבירות", offsides: "נבדלים", yellowCards: "כרטיסים צהובים", redCards: "כרטיסים אדומים",
} as const;
/** כל מה ששומרים מהתשובה של ESPN */
export const STAT_KEYS: ReadonlySet<string> = new Set([...Object.keys(NAMES), "accuratePasses", "totalPasses"]);

/** תיאור של אירוע אחד, והשחקן שעשה אותו */
export interface RawComment { text: string; who: string }
/** בעיטה חופשית שנבעטה ישר לשער. "wins a free kick" הוא רק מי שסחט אותה. */
export const isFreeKickShot = (text: string) => /from a direct free kick|from a free kick with/.test(text);

/** כמה בעט, וכמה מהן למסגרת */
export const shotsOf = (p: RawRosterPlayer) => {
  const stat = (name: string) => p.stats?.find((s) => s.name === name)?.value ?? 0;
  return { shots: stat("totalShots"), onTarget: stat("shotsOnTarget") };
};

/** מי בעט לשער, הכי הרבה קודם */
export function readShooters(rosters: RawRoster[], freeKicks: RawComment[], f: Pick<RawFixture, "team_h" | "team_a">, elements: RawElement[], espnId: EspnId): Shooter[] {
  return SIDES.flatMap((side) => {
    const team = teamAt(f, side);
    const squad = elements.filter((e) => e.team === team);
    return (ofTeam(rosters, espnId, team)?.roster ?? []).flatMap((p): Shooter[] => {
      const name = p.athlete.displayName;
      const made = shotsOf(p);
      return made.shots ? [{ who: { id: findPlayer(name, squad), name }, side, ...made, freeKicks: freeKicks.filter((c) => c.who === name).length }] : [];
    });
  }).sort((a, b) => b.shots - a.shots || b.onTarget - a.onTarget);
}

/** מי תיקל, הכי הרבה קודם. FPL נותן את זה לכל שחקן. */
export function readDefence(raw: RawBundle, f: Pick<RawFixture, "team_h" | "team_a">): Defence[] {
  return raw.bootstrap.elements.flatMap((e): Defence[] => {
    const s = raw.live.elements[e.id]?.stats;
    if (!s || (e.team !== f.team_h && e.team !== f.team_a)) return [];
    const d = { tackles: s.tackles ?? 0, blocks: s.clearances_blocks_interceptions ?? 0, recoveries: s.recoveries ?? 0 };
    return d.tackles + d.blocks + d.recoveries > 0 ? [{ who: { id: e.id, name: e.web_name }, side: e.team === f.team_h ? "h" : "a", ...d }] : [];
  }).sort((a, b) => b.tackles - a.tackles || b.blocks - a.blocks || b.recoveries - a.recoveries);
}

/** סכום ה-xG של שחקני הקבוצה ב-FPL. ESPN לא מפרסם אותו. */
export function expectedGoals(raw: RawBundle, team: number): number {
  return sumOf(raw.bootstrap.elements.filter((e) => e.team === team), (e) => Number(raw.live.elements[e.id]?.stats.expected_goals) || 0);
}

/** רשימה ריקה עד שיש נתונים לשתי הקבוצות */
export function readStats(teams: RawTeamStats[], f: Pick<RawFixture, "team_h" | "team_a">, espnId: EspnId, xg?: { h: number; a: number }): MatchStat[] {
  const side = (team: number) => new Map((ofTeam(teams, espnId, team)?.statistics ?? []).map((s) => [s.name, Number(s.displayValue)]));
  const h = side(f.team_h), a = side(f.team_a);
  const out: MatchStat[] = [];
  const add = (name: string, x: number | undefined, y: number | undefined, unit?: "%") => {
    if (x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)) return;
    out.push({ name, h: x, a: y, ...(unit && { unit }) });
  };
  for (const [key, name] of Object.entries(NAMES)) {
    const x = h.get(key), y = a.get(key);
    if (key === "possessionPct") {
      // לפני הנתון הראשון ESPN נותן אפס לשתיהן. העיגול נעשה פעם אחת, כדי שהסכום יהיה 100.
      if (x && y) add(name, Math.round(x), 100 - Math.round(x), "%");
      continue;
    }
    if (key === "redCards" && !x && !y) continue;
    add(name, x, y);
    if (key === "shotsOnTarget" && x !== undefined && y !== undefined && xg && xg.h + xg.a > 0) add("שערים צפויים (xG)", Number(xg.h.toFixed(2)), Number(xg.a.toFixed(2)));
    if (key === "wonCorners") {
      const rate = (m: Map<string, number>) => { const all = m.get("totalPasses"); return all ? Math.round((100 * (m.get("accuratePasses") ?? 0)) / all) : undefined; };
      add("דיוק במסירות", rate(h), rate(a), "%");
    }
  }
  return out.some((s) => s.h > 0 || s.a > 0) ? out : [];
}

/** הנתונים של שתי הקבוצות במשחק: החזקה, בעיטות, קרנות ועוד. פונקציות טהורות. */
import type { MatchStat, RawBundle, RawFixture } from "./types";

export interface RawTeamStats { team: { id: string }; statistics?: { name: string; displayValue: string }[] }

/** השם ב-ESPN, ומה מוצג. לפי הסדר שבו זה מופיע. */
const NAMES = {
  possessionPct: "החזקת כדור", totalShots: "בעיטות", shotsOnTarget: "בעיטות למסגרת", wonCorners: "קרנות", saves: "הצלות",
  effectiveTackles: "תיקולים מוצלחים", interceptions: "חטיפות", foulsCommitted: "עבירות", offsides: "נבדלים", yellowCards: "כרטיסים צהובים", redCards: "כרטיסים אדומים",
} as const;
/** כל מה ששומרים מהתשובה של ESPN */
export const STAT_KEYS: ReadonlySet<string> = new Set([...Object.keys(NAMES), "accuratePasses", "totalPasses"]);

/** סכום ה-xG של שחקני הקבוצה ב-FPL. ESPN לא מפרסם אותו. */
export function expectedGoals(raw: RawBundle, team: number): number {
  return raw.bootstrap.elements.filter((e) => e.team === team).reduce((n, e) => n + (Number(raw.live.elements[e.id]?.stats.expected_goals) || 0), 0);
}

/** רשימה ריקה עד שיש נתונים לשתי הקבוצות */
export function readStats(teams: RawTeamStats[], f: Pick<RawFixture, "team_h" | "team_a">, espnId: (team: number) => number | undefined, xg?: { h: number; a: number }): MatchStat[] {
  const side = (team: number) => {
    const t = teams.find((x) => Number(x.team.id) === espnId(team));
    return new Map((t?.statistics ?? []).map((s) => [s.name, Number(s.displayValue)]));
  };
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

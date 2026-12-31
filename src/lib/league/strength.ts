import type { RawBootstrap, Strength, Upcoming } from "@/lib/types";

/** ממוצע 0, סטיית תקן 1 */
function normalize(totals: Record<number, number>): Record<number, number> {
  const v = Object.values(totals);
  const mean = v.reduce((a, b) => a + b, 0) / (v.length || 1);
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / (v.length || 1)) || 1;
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

/** בערך בין 1- ל-1 */
export function easeOf(s: Strength, opponent: number, home: boolean): { easeDef: number; easeAtk: number } {
  const venue = home ? 0.2 : -0.2;
  const round = (n: number) => Math.round(n * 100) / 100;
  return { easeDef: round(venue - 0.35 * (s.attack[opponent] ?? 0)), easeAtk: round(venue - 0.35 * (s.defence[opponent] ?? 0)) };
}

export const easeLevel = (n: number): "easy" | "mid" | "hard" => (n >= 0.2 ? "easy" : n <= -0.25 ? "hard" : "mid");

/** המשחקים הבאים של כל קבוצה לפי הסדר, עם רמת הקושי */
export function upcomingByTeam(b: RawBootstrap): Record<number, Upcoming[]> {
  const strength = teamStrength(b);
  const short = new Map(b.teams.map((t) => [t.id, t.short_name]));
  const out: Record<number, Upcoming[]> = {};
  for (const [event, list] of Object.entries(b.fixtures ?? {}).sort(([x], [y]) => Number(x) - Number(y))) {
    for (const f of list) {
      for (const [team, opponent, home] of [[f.team_h, f.team_a, true], [f.team_a, f.team_h, false]] as const) {
        (out[team] ??= []).push({ gw: Number(event), opponent: short.get(opponent) ?? "?", home, kickoff: f.kickoff_time, ...easeOf(strength, opponent, home) });
      }
    }
  }
  return out;
}

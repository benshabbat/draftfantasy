/** מי הרשים במחזור: נקודות, בעיטות, מצבים, הגנה והצלות. פונקציות טהורות. */
import type { RawElement, RawFixture, RawLive } from "@/lib/types";

/** מה ש-ESPN נותן על שחקן: בעיטות, וכמה בעיטות של אחרים הגיעו ממסירה שלו */
export interface Shots { shots: number; onTarget: number; created: number }
export interface RecapRow extends Shots {
  id: number; points: number; goals: number; assists: number; cleanSheet: number; xg: number; xa: number;
  defActions: number; tackles: number; saves: number; conceded: number;
}
export interface Recap {
  gw: number;
  /** כל המשחקים נגמרו */
  over: boolean;
  /** בכמה משחקים אין נתוני בעיטות */
  missing: number;
  rows: RecapRow[];
}

/** רק מי ששיחק */
export function recapRows(live: RawLive, shots: Record<number, Shots>): RecapRow[] {
  return Object.entries(live.elements).flatMap(([key, { stats: s }]): RecapRow[] => {
    const id = Number(key);
    if (!s.minutes) return [];
    return [{
      id, points: s.total_points ?? 0, goals: s.goals_scored ?? 0, assists: s.assists ?? 0, cleanSheet: s.clean_sheets ?? 0,
      xg: Number(s.expected_goals) || 0, xa: Number(s.expected_assists) || 0,
      defActions: s.defensive_contribution ?? 0, tackles: s.tackles ?? 0, saves: s.saves ?? 0, conceded: s.goals_conceded ?? 0,
      ...(shots[id] ?? { shots: 0, onTarget: 0, created: 0 }),
    }];
  });
}

/** מי שיחק במשחק בצד הזה. לפי המשחק עצמו, כי מאז הוא אולי עבר קבוצה. */
export function squadOf(live: RawLive, elements: RawElement[], f: Pick<RawFixture, "id" | "team_h" | "team_a">, side: "h" | "a"): RawElement[] {
  const [team, other] = side === "h" ? [f.team_h, f.team_a] : [f.team_a, f.team_h];
  return elements.filter((e) => e.team === team || (e.team !== other && live.elements[e.id]?.explain?.some(([, id]) => id === f.id)));
}

const count = (n: number, one: string, many: string) => (n === 1 ? one : `${n} ${many}`);
const did = (r: RecapRow) => [r.goals && count(r.goals, "שער", "שערים"), r.assists && count(r.assists, "בישול", "בישולים")].filter(Boolean).join(", ");

export interface Metric {
  id: string; title: string;
  /** השם הקצר, למי שבלט בכמה מדדים */
  short: string;
  value: (r: RecapRow) => number;
  /** שובר שוויון */
  then: (r: RecapRow) => number;
  note: (r: RecapRow) => string;
}
export const METRICS: Metric[] = [
  { id: "points", title: "הכי הרבה נקודות", short: "נקודות", value: (r) => r.points, then: (r) => r.goals + r.assists, note: did },
  { id: "shots", title: "הכי הרבה בעיטות לשער", short: "בעיטות", value: (r) => r.shots, then: (r) => r.onTarget, note: (r) => `${r.onTarget} למסגרת${r.goals ? `, ${count(r.goals, "שער", "שערים")}` : ""}` },
  { id: "xg", title: "הגיעו למצבי ההבקעה הכי טובים (xG)", short: "מצבי הבקעה", value: (r) => r.xg, then: (r) => r.shots, note: (r) => (r.goals ? `כבש ${count(r.goals, "שער", "שערים")}` : "לא כבש") },
  { id: "created", title: "הכינו הכי הרבה בעיטות לאחרים", short: "יצירת מצבים", value: (r) => r.created, then: (r) => r.xa, note: (r) => (r.assists ? count(r.assists, "בישול", "בישולים") : "בלי בישול") },
  { id: "defence", title: "הכי הרבה פעולות הגנה", short: "הגנה", value: (r) => r.defActions, then: (r) => r.tackles, note: (r) => (r.tackles ? count(r.tackles, "תיקול אחד", "תיקולים") : "בלי תיקולים") },
  { id: "saves", title: "הכי הרבה הצלות", short: "הצלות", value: (r) => r.saves, then: (r) => -r.conceded, note: (r) => (r.conceded ? `ספג ${r.conceded}` : "שער נקי") },
];

/** מהגבוה לנמוך, בלי מי שאין לו כלום */
export const ranked = (rows: RecapRow[], m: Metric): RecapRow[] =>
  rows.filter((r) => m.value(r) > 0).sort((a, b) => m.value(b) - m.value(a) || m.then(b) - m.then(a) || b.points - a.points || a.id - b.id);

export const TOP = 5;

/** מי שנמצא בין הראשונים בשני מדדים לפחות */
export function standouts(rows: RecapRow[]): { row: RecapRow; in: string[] }[] {
  const seen = new Map<number, { row: RecapRow; in: string[] }>();
  for (const m of METRICS) {
    for (const row of ranked(rows, m).slice(0, TOP)) {
      const hit = seen.get(row.id) ?? { row, in: [] };
      hit.in.push(m.short);
      seen.set(row.id, hit);
    }
  }
  return [...seen.values()].filter((x) => x.in.length >= 2).sort((a, b) => b.in.length - a.in.length || b.row.points - a.row.points);
}

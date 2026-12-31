import { summarize } from "@/lib/league/season";
import type { PlayerGame, PlayerLive } from "@/lib/types";

export const MAX_COMPARE = 3;

export interface Metric {
  key: string;
  label: string;
  /** null: אין נתון, או שהמדד לא רלוונטי לעמדה */
  values: (number | null)[];
  digits: number;
  extra?: (string | null)[];
}

/** המדדים של כל השחקנים זה מול זה. בכולם גבוה יותר עדיף. */
export function compareMetrics(list: { p: PlayerLive; games: PlayerGame[] | undefined }[]): Metric[] {
  const seasons = list.map(({ p, games }) => (games?.length ? summarize(games, p.type) : null));
  type S = NonNullable<(typeof seasons)[number]>;
  const base = (key: string, label: string, pick: (p: PlayerLive) => number | null, digits = 0): Metric => ({ key, label, digits, values: list.map(({ p }) => pick(p)) });
  const season = (key: string, label: string, pick: (s: S) => number, digits = 0, extra?: (s: S) => string, when: (p: PlayerLive) => boolean = () => true): Metric => ({
    key, label, digits,
    values: seasons.map((s, i) => (s && when(list[i]!.p) ? pick(s) : null)),
    extra: extra && seasons.map((s, i) => (s && when(list[i]!.p) ? extra(s) : null)),
  });
  const field = (p: PlayerLive) => p.type > 1;

  return [
    base("total", "נקודות העונה", (p) => p.total),
    base("form", "כושר", (p) => p.form, 1),
    season("last5", "ממוצע ב-5 אחרונים", (s) => s.last5, 1),
    season("average", "ממוצע למשחק", (s) => s.average, 1),
    season("per90", "נקודות ל-90 דקות", (s) => s.per90, 1),
    base("minutes", "דקות העונה", (p) => p.seasonMinutes),
    base("starts", "פעמים בהרכב", (p) => p.starts),
    base("recent", "פתח ב-5 האחרונים", (p) => p.recent && p.recent.filter((g) => g.started).length),
    season("goals", "שערים", (s) => s.goals, 0, (s) => `xG ${s.xg.toFixed(1)}`, field),
    season("assists", "בישולים", (s) => s.assists, 0, (s) => `xA ${s.xa.toFixed(1)}`, field),
    season("sheets", "שער נקי", (s) => s.cleanSheets, 0, undefined, (p) => p.type < 4),
    season("defence", "משחקים עם נקודות הגנה", (s) => s.defHits, 0, undefined, field),
    season("saves", "הצלות", (s) => s.saves, 0, undefined, (p) => p.type === 1),
    season("bonus", "בונוס", (s) => s.bonus),
  ].filter((m) => m.values.some((v) => v !== null && v !== 0));
}

/** מי מוביל במדד. ריק כשיש שוויון בין כולם, או פחות משני ערכים להשוות. */
export function leadersOf(m: Metric): number[] {
  const known = m.values.filter((v) => v !== null);
  if (known.length < 2) return [];
  const round = (v: number) => Number(v.toFixed(m.digits));
  const best = Math.max(...known.map(round));
  const lead = m.values.flatMap((v, i) => (v !== null && round(v) === best ? [i] : []));
  return lead.length === known.length ? [] : lead;
}

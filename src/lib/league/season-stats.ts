import { sumOf } from "@/lib/math";
import type { ManagerStats, Pos, RawBundle, SeasonRow, SeasonStats } from "@/lib/types";
import { ownerMap } from "./ownership";
import { hasLeft, shortNames } from "./raw";

/** המספרים של כל שחקן מתחילת העונה, ומה הסגלים של המנג'רים שווים. בלי מי שעזב ובלי מי שלא שיחק. */
export function buildSeasonStats(raw: RawBundle): SeasonStats {
  const owner = ownerMap(raw.ownership);
  const short = shortNames(raw.bootstrap);
  const rows = raw.bootstrap.elements.flatMap((e): SeasonRow[] => (hasLeft(e) || !e.minutes ? [] : [{
    id: e.id, name: e.web_name, team: short.get(e.team) ?? "?", type: e.element_type as Pos, ownerId: owner.get(e.id) ?? null,
    points: e.total_points, form: Number(e.form) || 0, minutes: e.minutes, starts: e.starts ?? 0,
    goals: e.goals_scored ?? 0, xg: Number(e.expected_goals) || 0, assists: e.assists ?? 0, xa: Number(e.expected_assists) || 0,
    cleanSheets: e.clean_sheets ?? 0, conceded: e.goals_conceded ?? 0, saves: e.saves ?? 0,
    defActions: e.defensive_contribution ?? 0, tackles: e.tackles ?? 0, bonus: e.bonus ?? 0, yellow: e.yellow_cards ?? 0,
  }]));

  const managers = raw.league.league_entries.flatMap((m): ManagerStats[] => {
    if (m.entry_id === null) return [];
    const squad = rows.filter((r) => r.ownerId === m.entry_id);
    const sum = (pick: (r: SeasonRow) => number) => sumOf(squad, pick);
    const scores = raw.league.matches.filter((x) => x.finished).sort((a, b) => a.event - b.event).flatMap((x) => {
      const mine = x.league_entry_1 === m.id ? x.league_entry_1_points : x.league_entry_2 === m.id ? x.league_entry_2_points : undefined;
      return mine === undefined ? [] : [mine];
    });
    return [{
      entryId: m.entry_id, points: sum((r) => r.points), form: sum((r) => r.form), goals: sum((r) => r.goals), xg: sum((r) => r.xg),
      assists: sum((r) => r.assists), xa: sum((r) => r.xa), defActions: sum((r) => r.defActions), bonus: sum((r) => r.bonus), scores,
    }];
  });
  return { rows, managers };
}

export type Mode = "total" | "per90";
export interface Column<T> { id: string; label: string; title: string; value: (r: T) => number; digits?: number; /** אפשר לחשב ל-90 דקות */ rate?: true; /** רק לעמדות האלה */ only?: Pos[]; /** נמוך זה טוב */ low?: true }

export const COLUMNS: Column<SeasonRow>[] = [
  { id: "points", label: "נק'", title: "נקודות", value: (r) => r.points, rate: true },
  { id: "form", label: "כושר", title: "כושר: ממוצע נקודות בחודש האחרון", value: (r) => r.form, digits: 1 },
  { id: "goals", label: "שערים", title: "שערים", value: (r) => r.goals, rate: true, only: [2, 3, 4] },
  { id: "xg", label: "xG", title: "xG: איכות המצבים שהגיע אליהם", value: (r) => r.xg, digits: 1, rate: true, only: [2, 3, 4] },
  { id: "luck", label: "מעל xG", title: "שערים מעל או מתחת למצבים שלו", value: (r) => r.goals - r.xg, digits: 1, only: [2, 3, 4] },
  { id: "assists", label: "בישולים", title: "בישולים", value: (r) => r.assists, rate: true, only: [2, 3, 4] },
  { id: "xa", label: "xA", title: "xA: איכות המצבים שיצר לאחרים", value: (r) => r.xa, digits: 1, rate: true, only: [2, 3, 4] },
  { id: "cleanSheets", label: "נקי", title: "משחקים בלי ספיגה", value: (r) => r.cleanSheets, only: [1, 2] },
  { id: "saves", label: "הצלות", title: "הצלות", value: (r) => r.saves, rate: true, only: [1] },
  { id: "conceded", label: "ספג", title: "שערים שספגה הקבוצה כשהיה על הדשא", value: (r) => r.conceded, rate: true, only: [1, 2], low: true },
  { id: "defActions", label: "הגנה", title: "פעולות הגנה", value: (r) => r.defActions, rate: true, only: [2, 3, 4] },
  { id: "tackles", label: "תיקולים", title: "תיקולים", value: (r) => r.tackles, rate: true, only: [2, 3, 4] },
  { id: "bonus", label: "בונוס", title: "נקודות בונוס", value: (r) => r.bonus, rate: true },
  { id: "minutes", label: "דקות", title: "דקות", value: (r) => r.minutes },
  { id: "starts", label: "פתח", title: "פתח בהרכב", value: (r) => r.starts },
  { id: "yellow", label: "צהובים", title: "כרטיסים צהובים", value: (r) => r.yellow },
];

/** העמודות שמתאימות לעמדה. בלי עמדה: מה ששייך לרוב השחקנים. */
export const columnsFor = (pos: Pos | 0) => COLUMNS.filter((c) => !c.only || (pos === 0 ? c.only.length > 1 : c.only.includes(pos)));

export const valueOf = (c: Column<SeasonRow>, r: SeasonRow, mode: Mode) => (mode === "per90" && c.rate ? (c.value(r) / r.minutes) * 90 : c.value(r));
export const showValue = (c: Column<never>, v: number, mode: Mode = "total") => {
  const text = v.toFixed(mode === "per90" && c.rate ? 2 : c.digits ?? 0);
  return c.id === "luck" && v > 0 && Number(text) !== 0 ? `+${text}` : text.replace(/^-(0(?:\.0+)?)$/, "$1");
};

/** ל-90 דקות משווים רק מי ששיחק לפחות רבע מהדקות, אחרת מחליף עם שער אחד יוצא ראשון */
export const minMinutes = (rows: SeasonRow[]) => Math.max(0, ...rows.map((r) => r.minutes)) / 4;

export function rankRows(rows: SeasonRow[], c: Column<SeasonRow>, mode: Mode, flip = false): SeasonRow[] {
  const floor = mode === "per90" || c.low ? minMinutes(rows) : 0;
  const sign = (c.low ? 1 : -1) * (flip ? -1 : 1);
  return rows.filter((r) => r.minutes >= floor).sort((a, b) => sign * (valueOf(c, a, mode) - valueOf(c, b, mode)) || b.points - a.points || a.id - b.id);
}

export const MANAGER_COLUMNS: Column<ManagerStats>[] = [
  { id: "points", label: "נק'", title: "נקודות", value: (m) => m.points },
  { id: "form", label: "כושר", title: "כושר", value: (m) => m.form, digits: 0 },
  { id: "goals", label: "שערים", title: "שערים", value: (m) => m.goals },
  { id: "xg", label: "xG", title: "מצבי הבקעה (xG)", value: (m) => m.xg, digits: 1 },
  { id: "assists", label: "בישולים", title: "בישולים", value: (m) => m.assists },
  { id: "xa", label: "xA", title: "יצירת מצבים (xA)", value: (m) => m.xa, digits: 1 },
  { id: "defActions", label: "הגנה", title: "פעולות הגנה", value: (m) => m.defActions },
  { id: "bonus", label: "בונוס", title: "בונוס", value: (m) => m.bonus },
];

/** המקום של מנג'ר בכל מדד, מהחזק לחלש. שוויון: אותו מקום. */
export const placesOf = (all: ManagerStats[], entryId: number) => {
  const me = all.find((m) => m.entryId === entryId);
  return !me ? [] : MANAGER_COLUMNS.map((c) => ({ id: c.id, title: c.title, place: 1 + all.filter((m) => c.value(m) > c.value(me)).length })).sort((a, b) => a.place - b.place);
};
export const placesText = (list: ReturnType<typeof placesOf>) => list.map((p) => `${p.title} (מקום ${p.place})`).join(", ");

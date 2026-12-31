/** מהסגלים של ESPN להרכבים על המגרש: מי פותח, באיזה מערך, ומי על הספסל. פונקציות טהורות. */
import { sumOf } from "@/lib/math";
import type { LineupPlayer, LineupSide, MatchLineup, RawElement, RawFixture, TimelineEvent, XiRole } from "@/lib/types";
import { ofTeam, type EspnId } from "./espn-teams";
import { findPlayer } from "./timeline";

export interface RawRosterPlayer {
  starter?: boolean; jersey?: string; formationPlace?: string;
  athlete: { displayName: string }; position?: { abbreviation?: string }; stats?: { name: string; value: number }[];
}
export interface RawRoster { team: { id: string }; formation?: string; roster?: RawRosterPlayer[] }
/** התפקיד ברישום של ESPN, כמו CD-L */
export const posOf = (p: RawRosterPlayer) => p.position?.abbreviation?.toUpperCase() ?? "";

/** כמה גבוה התפקיד על המגרש, מהשוער לחלוץ */
function depth(pos: string): number {
  if (/^G/.test(pos)) return 0;
  if (/WB/.test(pos)) return 1.5;
  if (/B$|^CD|^CB|^SW|^D$/.test(pos)) return 1;
  if (/^DM/.test(pos)) return 2;
  if (/^[LR]M/.test(pos)) return 3;
  if (/^(C?M)/.test(pos)) return 2.8;
  if (/^AM/.test(pos)) return 4;
  return /W$|^CF-/.test(pos) ? 4.5 : 5;
}
/** בשעה שלפני המשחק התפקיד לפעמים כללי, D או M, ורק מספר המקום במערך מדויק. שורה אחרי שורה משמאל לימין, כמו שנראה במשחקים שבהם יש את שניהם. */
const PLACES: Record<string, number[][]> = {
  "4-2-3-1": [[3, 6, 5, 2], [4, 8], [11, 10, 7], [9]],
  "4-3-3": [[3, 6, 5, 2], [8, 4, 7], [11, 9, 10]],
  "3-4-2-1": [[4, 5, 6], [3, 8, 7, 2], [11, 10], [9]],
};
/** במערך אחר: המקומות הקבועים, 3 ו-11 משמאל, 2 ו-7 מימין */
const PLACE_ACROSS: Record<number, number> = { 3: -2, 11: -1.5, 6: -1, 4: -0.5, 8: 0.5, 5: 1, 7: 1.5, 2: 2 };
/** משמאל לימין, מנקודת המבט של הקבוצה */
const side = (pos: string) => (/^L/.test(pos) ? -2 : /^R/.test(pos) ? 2 : /-L$/.test(pos) ? -1 : /-R$/.test(pos) ? 1 : 0);
const across = (p: Placed) => side(p.pos) || (/^[DM]$/.test(p.pos) ? PLACE_ACROSS[p.place] ?? 0 : 0);
interface Placed { pos: string; place: number }
const total = (sizes: number[]) => sumOf(sizes, (n) => n);

/** שורות המגרש, השוער ראשון. המערך קובע כמה בכל שורה, ובלי מערך תקין מחלקים להגנה, קישור והתקפה. */
export function rowsOf<T extends Placed>(xi: T[], formation: string | undefined): T[][] {
  const known = PLACES[formation ?? ""];
  if (known && xi.some((p) => /^[DM]$/.test(p.pos))) {
    const rows = [[1], ...known].map((r) => r.map((n) => xi.find((p) => p.place === n)));
    if (rows.flat().every((p) => p !== undefined)) return rows as T[][];
  }
  const sorted = [...xi].sort((a, b) => depth(a.pos) - depth(b.pos));
  const [keeper, ...field] = sorted;
  if (!keeper) return [];
  const sizes = formation?.split("-").map(Number) ?? [];
  const valid = sizes.length > 1 && sizes.every((n) => n > 0) && total(sizes) === field.length;
  const rows = valid
    ? sizes.map((n, i) => field.slice(total(sizes.slice(0, i))).slice(0, n))
    : [field.filter((p) => depth(p.pos) < 2), field.filter((p) => depth(p.pos) >= 2 && depth(p.pos) < 4.5), field.filter((p) => depth(p.pos) >= 4.5)];
  return [[keeper], ...rows.filter((r) => r.length).map((r) => r.sort((a, b) => across(a) - across(b)))];
}

/** null עד ששתי הקבוצות פרסמו 11 פותחים */
export function readLineup(rosters: RawRoster[], f: Pick<RawFixture, "team_h" | "team_a">, elements: RawElement[], espnId: EspnId): MatchLineup | null {
  const side = (team: number): LineupSide | null => {
    const raw = ofTeam(rosters, espnId, team);
    const squad = elements.filter((e) => e.team === team);
    const list = (raw?.roster ?? []).map((r) => ({
      starter: r.starter === true, pos: posOf(r), place: Number(r.formationPlace),
      player: { id: findPlayer(r.athlete.displayName, squad), name: r.athlete.displayName, shirt: r.jersey ?? "" } satisfies LineupPlayer,
    }));
    const xi = list.filter((p) => p.starter);
    if (xi.length !== 11) return null;
    return {
      formation: raw?.formation || null,
      rows: rowsOf(xi, raw?.formation).map((r) => r.map((p) => p.player)),
      bench: list.filter((p) => !p.starter).map((p) => p.player),
    };
  };
  const [h, a] = [side(f.team_h), side(f.team_a)];
  return h && a ? { h, a } : null;
}

/** האם שחקן פותח, על הספסל או מחוץ לסגל. null כשאין הרכבים, או כשיש בסגל שם שלא זוהה ואולי זה הוא. */
export function xiRole(side: LineupSide | undefined, id: number): XiRole | null {
  if (!side) return null;
  const xi = side.rows.flat();
  if (xi.some((p) => p.id === id)) return "start";
  if (side.bench.some((p) => p.id === id)) return "bench";
  return [...xi, ...side.bench].some((p) => p.id === null) ? null : "out";
}

const same = (a: { id: number | null; name: string }, b: { id: number | null; name: string } | null) => b !== null && (a.id !== null && b.id !== null ? a.id === b.id : a.name === b.name);

/** מתי שחקן נכנס ומתי יצא */
export function subMinutes(p: LineupPlayer, events: TimelineEvent[]): { on: string | null; off: string | null } {
  const subs = events.filter((e) => e.kind === "sub");
  return { on: subs.find((e) => same(p, e.who))?.minute ?? null, off: subs.find((e) => same(p, e.other))?.minute ?? null };
}

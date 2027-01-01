import type { LiveState, RawBootstrap, RawLeague, RawNextFixture, Round } from "@/lib/types";
import { isOfficial } from "./duel";
import { roundOver } from "./fixtures";
import { rivalIn } from "./raw";

const passed = (at: string | null, now: string) => at !== null && Date.parse(at) <= Date.parse(now);
/** סבב ה-waiver של המחזור כבר רץ, אז מי שנעול לא יגיע אליו */
export const waiverRan = (r: Pick<Round, "waivers">, now: string) => passed(r.waivers, now);
/** מהסבב ועד הנעילה לוקחים מי שפנוי מיד, בלי תור */
export const takeNow = (r: Pick<Round, "waivers" | "deadline">, now: string) => waiverRan(r, now) && !passed(r.deadline, now);
/** הסבב הקרוב שעוד לא רץ. אחרי הסבב של המחזור הבא זה כבר הסבב שאחריו. */
export function nextWaiver({ events }: Pick<RawBootstrap, "events">, now: string): { gw: number; at: string } | null {
  const e = events.data.find((x) => x.waivers_time && !passed(x.waivers_time, now));
  return e ? { gw: e.id, at: e.waivers_time } : null;
}

/** המחזור הבא, מהרגע ש-FPL סגר את הנוכחי ועד שהבא נפתח. בזמן הזה הוא העיקר, והתוצאה הישנה יורדת לשורה. אחרת null. */
export const betweenRounds = (d: Pick<LiveState, "next" | "duels" | "fixtures"> | null | undefined) => (d?.next && roundOver(d) && isOfficial(d) ? d.next : null);

/** המועדים של המחזור הבא לפי הסדר, ואיך אומרים שמחכים להם. הרווח אחרי "עד" קשיח, כדי ששורה לא תיגמר בו. */
export const UNTIL = { waiver: "עד\u00a0ה-waiver", lock: "עד\u00a0הנעילה", kickoff: "עד\u00a0המשחק הראשון" } as const;
export interface Stop { kind: keyof typeof UNTIL; at: string }
/** המועד הקרוב של המחזור הבא. null: אין מחזור הבא, או שהוא כבר התחיל. */
export function nextStop({ next, upcoming }: Pick<LiveState, "next" | "upcoming">, now: string): Stop | null {
  if (!next) return null;
  const kickoffs = Object.values(upcoming).flat().flatMap((u) => (u.gw === next.gw && u.kickoff ? [u.kickoff] : []));
  const stops: [Stop["kind"], string | null | undefined][] = [["waiver", next.waivers], ["lock", next.deadline], ["kickoff", kickoffs.sort()[0]]];
  for (const [kind, at] of stops) if (at && !passed(at, now)) return { kind, at };
  return null;
}

/** מחזור עתידי: המשחקים לפי הסדר, המועדים, ומי היריב שלי בו */
export function buildRound(gw: number, list: RawNextFixture[], bootstrap: RawBootstrap, league: RawLeague, entryId: number): Round {
  const teams = new Map(bootstrap.teams.map((t) => [t.id, t]));
  const event = bootstrap.events.data.find((e) => e.id === gw);
  const rival = rivalIn(league, gw, league.league_entries.find((e) => e.entry_id === entryId)?.id);
  return {
    gw,
    waivers: event?.waivers_time ?? null,
    deadline: event?.deadline_time ?? null,
    opponentEntryId: league.league_entries.find((e) => e.id === rival)?.entry_id ?? null,
    fixtures: list
      .map((f) => {
        const h = teams.get(f.team_h), a = teams.get(f.team_a);
        return { id: f.id, home: h?.short_name ?? "?", away: a?.short_name ?? "?", homeName: h?.name ?? "", awayName: a?.name ?? "", kickoff: f.kickoff_time };
      })
      // מה שאין לו מועד בסוף
      .sort((x, y) => (x.kickoff ?? "9").localeCompare(y.kickoff ?? "9") || x.id - y.id),
  };
}

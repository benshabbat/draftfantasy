import { sumOf } from "@/lib/math";
import { newestFirst } from "@/lib/time";
import type { Claim, LiveState, Market, Rated } from "@/lib/types";
import { effectiveXI } from "./autosub";
import { bestLineup, threats, type Lineup } from "./lineup";
import { easeFor, easeLevel } from "./strength";

/** משחק שבו שחקן שלי ושחקן שלו נפגשים */
export interface Clash { mine: number[]; his: number[]; myTeam: string; hisTeam: string }

export interface RivalProfile {
  /** המקום בטבלה */
  place: number;
  /** מתי ניפגש, מהקרוב לרחוק */
  meetings: number[];
  /** המחזור הנוכחי: כמה צבר, וכמה נשאר לו על הספסל */
  score: number | null;
  benched: number;
  lineup: Lineup | null;
  threats: Rated[];
  /** פותחים צפויים שמחכה להם משחק קשה */
  hard: number[];
  out: number[];
  doubt: number[];
  needs: Market["race"][number]["needs"];
  clashes: Clash[];
  /** לפניי בתור ה-waiver. null: הסדר לא ידוע */
  ahead: boolean | null;
  pick: number | null;
  /** חילופים שבוצעו, האחרון ראשון, ובקשות שמישהו הקדים אותו בהן */
  done: Claim[];
  lost: number;
}

/** כל מה שידוע על מנג'ר אחד, לקראת המחזור הבא */
export function rivalProfile(d: LiveState, market: Market, rivalId: number, meId: number): RivalProfile {
  const gw = d.next?.gw;
  const lineup = bestLineup(market.squads[rivalId] ?? []);
  const xi = lineup?.xi ?? [];
  const myXi = bestLineup(market.squads[meId] ?? [])?.xi ?? [];
  const gamesOf = (id: number) => (d.upcoming[d.players[id]?.teamId ?? -1] ?? []).filter((u) => u.gw === gw);

  const clashes = new Map<string, Clash>();
  for (const his of xi) {
    const p = d.players[his.id];
    if (!p) continue;
    for (const u of gamesOf(his.id)) {
      const mine = myXi.filter((m) => d.players[m.id]?.team === u.opponent).map((m) => m.id);
      if (!mine.length) continue;
      const c = clashes.get(p.team) ?? { mine, his: [], myTeam: u.opponent, hisTeam: p.team };
      if (!c.his.includes(his.id)) c.his.push(his.id);
      clashes.set(p.team, c);
    }
  }

  const side = d.duels.flatMap((x) => [x.a, x.b]).find((s) => s.entryId === rivalId);
  const playing = new Set(side && effectiveXI(side.slots).map((s) => s.id));
  const race = market.race.find((r) => r.entryId === rivalId);
  const myPick = market.race.find((r) => r.entryId === meId)?.pick ?? null;
  const pick = race?.pick ?? null;
  const claims = market.rounds.flatMap((r) => r.claims).filter((c) => c.entryId === rivalId);
  return {
    place: 1 + d.table.findIndex((r) => r.entryId === rivalId),
    meetings: market.calendar.filter((c) => c.rivalId === rivalId).map((c) => c.gw),
    score: side?.slots.length ? side.projected : null,
    benched: sumOf((side?.slots ?? []).filter((s) => !playing.has(s.id)), (s) => d.players[s.id]?.points ?? 0),
    lineup,
    threats: threats(xi),
    hard: xi.filter((p) => { const g = gamesOf(p.id); return g.length > 0 && g.every((u) => easeLevel(easeFor(p.type, u)) === "hard"); }).map((p) => p.id),
    out: race?.out ?? [], doubt: race?.doubt ?? [], needs: race?.needs ?? [],
    clashes: [...clashes.values()],
    ahead: pick === null || myPick === null ? null : pick < myPick,
    pick,
    done: claims.filter((c) => c.result === "done").sort((a, b) => newestFirst(a, b) || b.id - a.id),
    lost: claims.filter((c) => c.result === "taken").length,
  };
}

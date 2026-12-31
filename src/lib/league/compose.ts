import type { Duel, Fixture, LiveState, MatchEvent, Move, RawBundle, Side } from "@/lib/types";
import { effectiveXI, projectSubs } from "./autosub";
import { movedAt } from "./moves";
import { phaseOf, playerBook } from "./player-book";
import { upcomingByTeam } from "./strength";
import { buildTable } from "./table";

const EVENT_KINDS: Record<string, MatchEvent["kind"]> = {
  goals_scored: "goal",
  assists: "assist",
  own_goals: "own",
  yellow_cards: "yellow",
  red_cards: "red",
  penalties_saved: "penSaved",
  penalties_missed: "penMissed",
};

/** מרכיב מכל התשובות הגולמיות מצב אחד שהמסך יכול להציג. פונקציה טהורה, בלי רשת. */
export function compose(raw: RawBundle, opts: { entryId: number; now: string; demo?: boolean; extra?: number[] }): LiveState {
  const { bootstrap, league, live, ownership, picks } = raw;
  const gw = raw.game.current_event ?? raw.game.next_event ?? 1;

  const { player, short, minutes, teams, own, elements } = playerBook(raw);

  const entries = new Map(league.league_entries.map((e) => [e.id, e]));
  const nameOf = (id: number) => {
    const e = entries.get(id);
    return e ? `${e.player_first_name} ${e.player_last_name}`.trim() : "ממוצע";
  };

  const buildSide = (leagueEntryId: number): Side => {
    const e = entries.get(leagueEntryId);
    const entryId = e?.entry_id ?? 0;
    const slots = projectSubs(picks[entryId] ?? { picks: [] }, player);
    const xi = effectiveXI(slots);
    const sum = (ids: { id: number }[]) => ids.reduce((n, s) => n + player(s.id).points, 0);
    return {
      leagueEntryId,
      entryId,
      team: e?.entry_name ?? "",
      manager: nameOf(leagueEntryId),
      isMe: entryId === opts.entryId,
      slots,
      score: sum(slots.filter((s) => s.starter)),
      projected: sum(xi),
      playing: xi.filter((s) => player(s.id).phase === "live").length,
      toPlay: xi.filter((s) => player(s.id).phase === "pre").length,
    };
  };

  const duels: Duel[] = league.matches
    .filter((m) => m.event === gw)
    .map((m) => {
      let a = buildSide(m.league_entry_1);
      let b = buildSide(m.league_entry_2);
      if (b.isMe) [a, b] = [b, a];
      return { id: `${m.league_entry_1}-${m.league_entry_2}`, a, b, finished: m.finished };
    })
    .sort((x, y) => Number(y.a.isMe) - Number(x.a.isMe));

  const ownedIds = ownership.element_status.filter((o) => o.owner !== null).map((o) => o.element);

  const fixtures: Fixture[] = live.fixtures
    .map((f): Fixture => {
      const events: MatchEvent[] = [];
      for (const st of f.stats ?? []) {
        const kind = EVENT_KINDS[st.s];
        if (!kind) continue;
        for (const side of ["h", "a"] as const) {
          for (const x of st[side]) {
            events.push({ kind, playerId: x.element, name: player(x.element).name, count: x.value, side });
          }
        }
      }
      return {
        id: f.id,
        home: short(f.team_h),
        away: short(f.team_a),
        homeName: teams.get(f.team_h)?.name ?? "",
        awayName: teams.get(f.team_a)?.name ?? "",
        homeScore: f.team_h_score,
        awayScore: f.team_a_score,
        kickoff: f.kickoff_time,
        phase: phaseOf(f),
        minute: f.started ? minutes.get(f.id) ?? 0 : 0,
        events,
        owned: ownedIds
          .filter((id) => player(id).fixtureId === f.id)
          .sort((x, y) => player(y).points - player(x).points),
      };
    })
    .sort((x, y) => x.kickoff.localeCompare(y.kickoff) || x.id - y.id);

  const freeAgents = bootstrap.elements
    .filter((e) => own.has(e.id) && own.get(e.id)!.owner === null)
    .map((e) => player(e.id))
    .filter((p) => p.points > 2)
    .sort((x, y) => y.points - x.points || y.form - x.form)
    .slice(0, 8)
    .map((p) => p.id);

  const at = movedAt(raw);
  const moves: Move[] = raw.transactions
    .filter((t) => t.result === "a")
    .map((t) => ({ t, at: at(t) }))
    .sort((x, y) => Date.parse(y.at) - Date.parse(x.at) || y.t.id - x.t.id)
    .slice(0, 20)
    .map(({ t, at }) => {
      const e = league.league_entries.find((x) => x.entry_id === t.entry);
      return {
        id: t.id,
        entryId: t.entry,
        manager: e ? nameOf(e.id) : "",
        isMe: t.entry === opts.entryId,
        outId: t.element_out,
        outName: player(t.element_out).name,
        inId: t.element_in,
        inName: player(t.element_in).name,
        kind: t.kind === "w" ? "waiver" : "free",
        at,
      };
    });

  const nextId = raw.game.next_event;
  const nextEvent = nextId ? bootstrap.events.data.find((e) => e.id === nextId) : undefined;
  const mine = league.league_entries.find((e) => e.entry_id === opts.entryId);
  const nextMatch = mine && nextId
    ? league.matches.find((m) => m.event === nextId && (m.league_entry_1 === mine.id || m.league_entry_2 === mine.id))
    : undefined;

  const shown = new Set<number>([
    ...ownedIds,
    ...freeAgents,
    ...moves.flatMap((m) => [m.inId, m.outId]),
    ...(opts.extra ?? []).filter((id) => elements.has(id)),
    ...duels.flatMap((d) => [...d.a.slots, ...d.b.slots].map((s) => s.id)),
    ...fixtures.flatMap((f) => f.events.map((e) => e.playerId)),
  ]);

  const rivalId = nextMatch && mine ? (nextMatch.league_entry_1 === mine.id ? nextMatch.league_entry_2 : nextMatch.league_entry_1) : null;

  return {
    demo: opts.demo ?? false,
    updatedAt: opts.now,
    live: fixtures.some((f) => f.phase === "live"),
    leagueName: league.league.name,
    gw,
    lastGw: Math.max(gw, ...bootstrap.events.data.map((e) => e.id), ...Object.keys(bootstrap.fixtures ?? {}).map(Number)),
    me: mine?.id ?? null,
    players: Object.fromEntries([...shown].map((id) => [id, player(id)])),
    teamCodes: Object.fromEntries(bootstrap.teams.map((t) => [t.short_name, t.code])),
    managers: Object.fromEntries(
      league.league_entries
        .filter((e) => e.entry_id !== null)
        .map((e) => [e.entry_id!, { manager: nameOf(e.id), team: e.entry_name, isMe: e.entry_id === opts.entryId }]),
    ),
    duels,
    fixtures,
    table: buildTable(league.league_entries.map((e) => e.id), league.standings, duels, nameOf, (id) => entries.get(id)?.entry_name ?? "", (id) => entries.get(id)?.entry_id ?? 0, mine?.id ?? null),
    moves,
    freeAgents,
    upcoming: upcomingByTeam(bootstrap),
    next: nextId
      ? {
          gw: nextId,
          waivers: nextEvent?.waivers_time ?? null,
          deadline: nextEvent?.deadline_time ?? null,
          opponent: rivalId === null ? null : nameOf(rivalId),
          opponentEntryId: rivalId === null ? null : entries.get(rivalId)?.entry_id ?? null,
        }
      : null,
  };
}

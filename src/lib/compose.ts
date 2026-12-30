import { effectiveXI, projectSubs } from "./autosub";
import { dutiesByPlayer } from "./set-pieces";
import { easeOf, teamStrength } from "./strength";
import type {
  Duel, Fixture, LiveState, MatchEvent, Move, Phase, PlayerLive, Pos, RawBundle, RawFixture, Side, TableRow,
} from "./types";

const EVENT_KINDS: Record<string, MatchEvent["kind"]> = {
  goals_scored: "goal",
  assists: "assist",
  own_goals: "own",
  yellow_cards: "yellow",
  red_cards: "red",
  penalties_saved: "penSaved",
  penalties_missed: "penMissed",
};

const phaseOf = (f: RawFixture): Exclude<Phase, "none"> =>
  f.finished || f.finished_provisional ? "done" : f.started ? "live" : "pre";

/** מרכיב מכל התשובות הגולמיות מצב אחד שהמסך יכול להציג. פונקציה טהורה, בלי רשת. */
export function compose(raw: RawBundle, opts: { entryId: number; now: string; demo?: boolean; extra?: number[] }): LiveState {
  const { bootstrap, league, live, ownership, picks } = raw;
  const gw = raw.game.current_event ?? raw.game.next_event ?? 1;

  const teams = new Map(bootstrap.teams.map((t) => [t.id, t]));
  const short = (id: number) => teams.get(id)?.short_name ?? "?";
  const own = new Map(ownership.element_status.map((o) => [o.element, o]));
  const elements = new Map(bootstrap.elements.map((e) => [e.id, e]));
  const fixtureByTeam = new Map<number, RawFixture>();
  for (const f of live.fixtures) {
    fixtureByTeam.set(f.team_h, f);
    fixtureByTeam.set(f.team_a, f);
  }

  // ה-API משאיר minutes על אפס בזמן המשחק, אז לוקחים את השחקן עם הכי הרבה דקות.
  const minutes = new Map(live.fixtures.map((f) => [f.id, f.minutes]));
  for (const [id, v] of Object.entries(live.elements)) {
    const f = fixtureByTeam.get(elements.get(Number(id))?.team ?? 0);
    if (f) minutes.set(f.id, Math.max(minutes.get(f.id) ?? 0, v.stats.minutes ?? 0));
  }

  const duties = dutiesByPlayer(raw);

  const buildPlayer = (id: number): PlayerLive => {
    const e = elements.get(id);
    const s = live.elements[id]?.stats ?? {};
    const f = e ? fixtureByTeam.get(e.team) : undefined;
    const home = !!f && !!e && f.team_h === e.team;
    const o = own.get(id);
    return {
      id,
      code: e?.code,
      name: e?.web_name ?? `#${id}`,
      fullName: e ? `${e.first_name} ${e.second_name}`.trim() : "",
      teamId: e?.team ?? 0,
      team: e ? short(e.team) : "?",
      type: (e?.element_type ?? 3) as Pos,
      status: e?.status ?? "a",
      news: e?.news ?? "",
      form: Number(e?.form ?? 0),
      total: e?.total_points ?? 0,
      ownerId: o?.owner ?? null,
      locked: o?.status === "l",
      phase: f ? phaseOf(f) : "none",
      fixtureId: f?.id ?? null,
      opponent: f ? short(home ? f.team_a : f.team_h) : "",
      home,
      kickoff: f?.kickoff_time ?? null,
      minutes: s.minutes ?? 0,
      points: s.total_points ?? 0,
      goals: s.goals_scored ?? 0,
      assists: s.assists ?? 0,
      cleanSheet: s.clean_sheets ?? 0,
      bonus: s.bonus ?? 0,
      saves: s.saves ?? 0,
      yellow: s.yellow_cards ?? 0,
      red: s.red_cards ?? 0,
      ownGoals: s.own_goals ?? 0,
      penSaved: s.penalties_saved ?? 0,
      penMissed: s.penalties_missed ?? 0,
      defActions: s.defensive_contribution ?? 0,
      conceded: s.goals_conceded ?? 0,
      onPitch: !!f && phaseOf(f) === "live" && (s.minutes ?? 0) > 0 && (s.minutes ?? 0) >= (minutes.get(f.id) ?? 0) - 2,
      duties: duties.get(id) ?? [],
      breakdown: (live.elements[id]?.explain ?? []).flatMap(([lines]) =>
        lines.filter((l) => l.points !== 0).map((l) => ({ stat: l.stat, value: l.value, points: l.points }))),
    };
  };

  const cache = new Map<number, PlayerLive>();
  const player = (id: number) => {
    let p = cache.get(id);
    if (!p) cache.set(id, (p = buildPlayer(id)));
    return p;
  };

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

  const moves: Move[] = raw.transactions
    .filter((t) => t.result === "a")
    .sort((x, y) => y.added.localeCompare(x.added) || y.id - x.id)
    .slice(0, 20)
    .map((t) => {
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
        at: t.added,
      };
    });

  const nextId = raw.game.next_event;
  const nextEvent = nextId ? bootstrap.events.data.find((e) => e.id === nextId) : undefined;
  const mine = league.league_entries.find((e) => e.entry_id === opts.entryId);
  const nextMatch = mine && nextId
    ? league.matches.find((m) => m.event === nextId && (m.league_entry_1 === mine.id || m.league_entry_2 === mine.id))
    : undefined;

  const strength = teamStrength(bootstrap);
  const upcoming: LiveState["upcoming"] = {};
  for (const [event, list] of Object.entries(bootstrap.fixtures ?? {}).sort(([a], [b]) => Number(a) - Number(b))) {
    for (const f of list) {
      for (const [team, opponent, home] of [[f.team_h, f.team_a, true], [f.team_a, f.team_h, false]] as const) {
        (upcoming[team] ??= []).push({ gw: Number(event), opponent: short(opponent), home, kickoff: f.kickoff_time, ...easeOf(strength, opponent, home) });
      }
    }
  }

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
    upcoming,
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

/** טבלת הליגה כאילו המחזור הנוכחי נגמר עכשיו: 3 נקודות לניצחון, 1 לתיקו. */
function buildTable(
  ids: number[],
  standings: RawBundle["league"]["standings"],
  duels: Duel[],
  manager: (id: number) => string,
  team: (id: number) => string,
  entry: (id: number) => number,
  me: number | null,
): TableRow[] {
  const rows = new Map<number, TableRow>(
    ids.map((id) => {
      const s = standings.find((x) => x.league_entry === id);
      return [id, {
        leagueEntryId: id, entryId: entry(id), manager: manager(id), team: team(id), isMe: id === me,
        won: s?.matches_won ?? 0, drawn: s?.matches_drawn ?? 0, lost: s?.matches_lost ?? 0,
        pointsFor: s?.points_for ?? 0, pointsAgainst: s?.points_against ?? 0, total: s?.total ?? 0,
      }];
    }),
  );
  for (const d of duels) {
    if (d.finished) continue; // כבר נספר בטבלה הרשמית
    for (const [x, y] of [[d.a, d.b], [d.b, d.a]] as const) {
      const r = rows.get(x.leagueEntryId);
      if (!r) continue;
      r.pointsFor += x.projected;
      r.pointsAgainst += y.projected;
      if (x.projected > y.projected) { r.won++; r.total += 3; }
      else if (x.projected === y.projected) { r.drawn++; r.total += 1; }
      else r.lost++;
    }
  }
  return [...rows.values()].sort((a, b) => b.total - a.total || b.pointsFor - a.pointsFor || a.manager.localeCompare(b.manager));
}

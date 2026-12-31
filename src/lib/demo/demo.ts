import { espnTeam } from "@/lib/crests";
import { pointsOf } from "@/lib/league/season";
import { readLineup } from "@/lib/match/match-lineup";
import { readDefence, readShooters, readStats } from "@/lib/match/match-stats";
import { readTimeline } from "@/lib/match/timeline";
import type { Lineups, NewsItem, Pos, RawBundle, RawExplain, RawFixture, RawFixtureStat, RawHistory, RawStats, Stats, Timelines } from "@/lib/types";
import * as D from "./demo-data";

const rows = (s: string, sep: string | RegExp) => s.split(sep).map((r) => r.split("|"));
const PLAYED = new Map(D.PLAYED.split(" ").map((r) => {
  const [id, season, rounds] = r.split(":") as [string, string, string];
  return [id, { season: season.split(",").map(Number), rounds: rounds.split(",") }] as const;
}));
let startedAt: number | null = null;
const sinceFirstVisit = () => Date.now() - (startedAt ??= Date.now());

/** בונה מהצילום את אותו מבנה שמגיע מ-FPL. אחרי חצי דקה יש שער מומצא, כדי לראות איך נראית התראה. */
export function demoBundle(elapsed = sinceFirstVisit()): RawBundle {
  const stats: Record<string, { stats: Partial<RawStats>; explain?: RawExplain }> = {};
  for (const r of D.STATS.split(/\s+/)) {
    const [id, v] = r.split(":") as [string, string];
    const [minutes, goals_scored, assists, yellow_cards, bonus, saves, defensive_contribution, total_points] = v.split(",").map(Number);
    stats[id] = { stats: { minutes, goals_scored, assists, yellow_cards, bonus, saves, defensive_contribution, total_points } };
  }

  const elements = rows(`${D.ELEMENTS}\n${D.EXTRA.replaceAll("~", "\n")}`, "\n").map((r) => ({
    id: Number(r[0]), code: D.PLAYER_CODES[Number(r[0])], web_name: r[1]!,
    first_name: D.FIRST_NAMES[Number(r[0])] ?? "", second_name: r[1]!.replace(/^[A-Z]\./, ""),
    team: Number(r[2]), element_type: Number(r[3]), status: r[4]!, news: D.STATUS_NEWS[Number(r[0])]?.[0] ?? "", news_added: D.STATUS_NEWS[Number(r[0])]?.[1] ?? null, form: r[5]!, total_points: Number(r[6]),
    minutes: PLAYED.get(r[0]!)?.season[0], starts: PLAYED.get(r[0]!)?.season[1],
  }));
  const teamOf = new Map(elements.map((e) => [String(e.id), e.team]));

  const fixtures: RawFixture[] = rows(D.FIXTURES, "~").map((r) => {
    const [id, h, a] = [Number(r[0]), Number(r[1]), Number(r[2])];
    const started = r[4] !== "";
    return {
      id, team_h: h, team_a: a, kickoff_time: r[3]!, started, finished: false, finished_provisional: false, minutes: 0,
      team_h_score: started ? Number(r[4]) : null, team_a_score: started ? Number(r[5]) : null, stats: [],
    };
  });

  if (elapsed > 30_000) {
    Object.assign(stats["399"]!.stats, { goals_scored: 1, bonus: 3, total_points: 9 });
    Object.assign(stats["411"]!.stats, { assists: 1, bonus: 2, total_points: 6 });
    fixtures.find((f) => f.id === 174)!.team_a_score = 1;
  }

  for (const f of fixtures.filter((x) => x.started)) {
    f.stats = (["goals_scored", "assists", "yellow_cards"] as const).map((s): RawFixtureStat => {
      const pick = (team: number) =>
        Object.entries(stats).flatMap(([id, v]) => (teamOf.get(id) === team && v.stats[s] ? [{ element: Number(id), value: v.stats[s]! }] : []));
      return { s, h: pick(f.team_h), a: pick(f.team_a) };
    });
  }

  for (const e of elements) {
    const live = stats[e.id];
    const f = fixtures.find((x) => x.team_h === e.team || x.team_a === e.team);
    if (!live || !f) continue;
    live.stats.goals_conceded = (f.team_h === e.team ? f.team_a_score : f.team_h_score) ?? 0;
    live.explain = [[explain(live.stats, e.element_type as Pos), f.id]];
  }

  const entries = rows(D.ENTRIES, "\n").map((r) => ({
    id: Number(r[0]), entry_id: Number(r[1]), entry_name: r[2]!, player_first_name: r[3]!, player_last_name: "", squad: r[4]!.split(",").map(Number),
  }));
  const owner = new Map(entries.flatMap((e) => e.squad.map((id) => [id, e.entry_id] as const)));

  return {
    game: { current_event: 18, next_event: 19 },
    bootstrap: {
      elements,
      teams: rows(D.TEAMS, "~").map((r) => ({ id: Number(r[0]), name: r[1]!, short_name: r[2]!, code: Number(r[3]) })),
      events: {
        current: 18, next: 19,
        data: [
          { id: 18, deadline_time: "2026-12-29T18:00:00Z", waivers_time: "2026-12-28T18:00:00Z", finished: false },
          { id: 19, deadline_time: "2027-01-01T18:30:00Z", waivers_time: "2026-12-31T18:30:00Z", finished: false },
        ],
      },
      strength: D.STRENGTH,
      fixtures: Object.fromEntries(
        Object.entries(D.UPCOMING).map(([gw, list]) => [
          gw,
          rows(list, "~").map((r) => ({ id: Number(r[0]), team_h: Number(r[1]), team_a: Number(r[2]), kickoff_time: r[3]! })),
        ]),
      ),
    },
    league: {
      league: { id: 179546, name: "Farmers league + Playoff" },
      league_entries: entries.map(({ squad: _, ...e }, i) => ({ ...e, waiver_pick: i + 1 })),
      matches: rows(D.MATCHES, "~").map((r) => ({
        event: Number(r[0]), league_entry_1: Number(r[1]), league_entry_2: Number(r[2]), finished: false, started: r[0] === "18",
      })),
      standings: [],
    },
    live: { elements: stats, fixtures },
    ownership: {
      element_status: elements.map((e) => ({ element: e.id, owner: owner.get(e.id) ?? null, status: D.LOCKED.includes(e.id) ? "l" : "a" })),
    },
    transactions: rows(D.MOVES.replaceAll("\n", ""), "~").map((r) => ({
      id: Number(r[0]), entry: Number(r[1]), element_out: Number(r[2]), element_in: Number(r[3]), event: 18, kind: r[4]!, result: r[5]!,
      index: r[6] ? Number(r[6]) : null, added: r[7]!,
    })),
    setPieces: Object.fromEntries(
      D.SET_PIECES.split(" ").map((r) => {
        const [id, v] = r.split(":") as [string, string];
        const [corners, freeKicks, penalties] = v.split(",").map((n) => Number(n) || undefined);
        return [Number(id), { corners, freeKicks, penalties }];
      }),
    ),
    recent: [13, 14, 15, 16, 17].map((gw, i) => ({
      gw, teams: rows(D.TEAMS, "~").map((r) => Number(r[0])),
      players: Object.fromEntries([...PLAYED].map(([id, { rounds }]) => [id, [parseInt(rounds[i]!), Number(rounds[i]!.endsWith("s"))] as [number, number]])),
    })),
    picks: Object.fromEntries(entries.map((e) => [e.entry_id, { picks: e.squad.map((element, i) => ({ element, position: i + 1 })) }])),
  };
}

/** פירוט הניקוד. באתר האמיתי הוא מגיע מוכן מ-FPL. */
function explain(s: Partial<RawStats>, type: Pos): RawExplain[number][0] {
  return pointsOf({
    minutes: s.minutes ?? 0, goals: s.goals_scored ?? 0, assists: s.assists ?? 0, saves: s.saves ?? 0, conceded: s.goals_conceded ?? 0,
    yellow: s.yellow_cards ?? 0, bonus: s.bonus ?? 0, cleanSheet: 0, penSaved: 0, penMissed: 0, ownGoals: 0, red: 0, defActions: 0,
  }, type).map((l) => ({ ...l, name: l.stat }));
}

export const demoNews = (): Omit<NewsItem, "players">[] =>
  D.NEWS.map(([sourceId, source, title, url, at]) => ({ id: url, sourceId, source, title, url, at }));

/** אותם אירועים שהיו מגיעים מ-ESPN, דרך אותה פונקציה */
export function demoTimelines(raw: RawBundle): Timelines {
  const goal = raw.live.fixtures.find((f) => f.id === 174)?.team_a_score;
  const list = rows(`${D.TIMELINE}${goal ? `\n${D.TIMELINE_EXTRA}` : ""}`, "\n").map(([head, minute, team, text, names], i) => {
    const [match, type] = head!.split("~") as [string, string];
    return { match: Number(match), event: { id: `d${i}`, type: { type }, text: text!, clock: { value: Number(minute) * 60, displayValue: `${minute}'` }, team: { id: team! }, participants: names!.split(";").map((displayName) => ({ athlete: { displayName } })) } };
  });
  const code = new Map(raw.bootstrap.teams.map((t) => [t.id, espnTeam(t.short_name)]));
  return Object.fromEntries(raw.live.fixtures.filter((f) => f.started).map((f) =>
    [f.id, readTimeline(list.filter((x) => x.match === f.id).map((x) => x.event), f, raw.bootstrap.elements, (t) => code.get(t))]));
}

/** אותם נתונים שהיו מגיעים מ-ESPN, דרך אותה פונקציה */
export function demoStats(raw: RawBundle): Stats {
  const code = new Map(raw.bootstrap.teams.map((t) => [t.id, espnTeam(t.short_name)]));
  const names = D.STAT_NAMES.split(",");
  const list = rows(D.MATCH_STATS, "\n").map(([match, id, values]) => ({
    match: Number(match), team: { id: id! }, statistics: values!.split(",").map((displayValue, i) => ({ name: names[i]!, displayValue })),
  }));
  return Object.fromEntries(raw.live.fixtures.filter((f) => f.started).flatMap((f) => {
    const stats = readStats(list.filter((x) => x.match === f.id), f, (t) => code.get(t));
    const mine = rows(D.SHOTS, "\n").filter(([match]) => Number(match) === f.id).map(([, id, list]) => ({ id: id!, list: list!.split(",").map((p) => p.split(";") as [string, string, string, string]) }));
    const rosters = mine.map(({ id, list }) => ({ team: { id }, roster: list.map(([displayName, shots, target]) => ({ athlete: { displayName }, stats: [{ name: "totalShots", value: Number(shots) }, { name: "shotsOnTarget", value: Number(target) }] })) }));
    const freeKicks = mine.flatMap(({ list }) => list.flatMap(([who, , , n]) => Array.from({ length: Number(n) }, () => ({ text: "", who }))));
    return stats.length ? [[f.id, { teams: stats, shooters: readShooters(rosters, freeKicks, f, raw.bootstrap.elements, (t) => code.get(t)), defence: readDefence(raw, f) }]] : [];
  }));
}

/** משחק|קבוצה ב-ESPN|מערך|מספר;תפקיד;מקום;שם, והספסל אחרי לוכסן */
export function demoLineups(raw: RawBundle): Lineups {
  const code = new Map(raw.bootstrap.teams.map((t) => [t.id, espnTeam(t.short_name)]));
  type Row = [string, string, string, string];
  const rosters = D.LINEUPS.split("\n").filter(Boolean).map((r) => {
    const [match, id, formation, list] = r.split("|") as [string, string, string, string];
    const [xi, bench] = list.split("/").map((l) => l.split(",").map((p) => p.split(";") as Row)) as [Row[], Row[]];
    const row = (starter: boolean) => ([jersey, abbreviation, formationPlace, displayName]: Row) => ({ starter, jersey, formationPlace, position: { abbreviation }, athlete: { displayName } });
    return { match: Number(match), team: { id }, formation, roster: [...xi.map(row(true)), ...bench.map(row(false))] };
  });
  return Object.fromEntries(raw.live.fixtures.flatMap((f) => {
    const lineup = readLineup(rosters.filter((r) => r.match === f.id), f, raw.bootstrap.elements, (t) => code.get(t));
    return lineup ? [[f.id, lineup]] : [];
  }));
}

export function demoHistory(id: number): RawHistory {
  const { bootstrap } = demoBundle(0);
  const team = bootstrap.elements.find((e) => e.id === id)?.team;
  return {
    fixtures: Object.entries(bootstrap.fixtures ?? {}).flatMap(([gw, list]) =>
      list.filter((f) => f.team_h === team || f.team_a === team)
        .map((f) => ({ event: Number(gw), opponent: f.team_h === team ? f.team_a : f.team_h, is_home: f.team_h === team, kickoff_time: f.kickoff_time }))),
    history: id !== D.HISTORY_PLAYER ? [] : rows(D.HISTORY, "~").map((r) => {
      const [event, minutes, starts, total_points, goals_scored, assists, clean_sheets, bonus, defensive_contribution, goals_conceded, bps, clearances_blocks_interceptions, recoveries, tackles] =
        r.slice(0, 14).map(Number) as [number, number, number, number, number, number, number, number, number, number, number, number, number, number];
      return {
        event, minutes, starts, total_points, goals_scored, assists, clean_sheets, bonus, defensive_contribution, goals_conceded, bps,
        clearances_blocks_interceptions, recoveries, tackles, saves: 0, yellow_cards: 0, red_cards: 0, own_goals: 0, penalties_saved: 0, penalties_missed: 0,
        expected_goals: r[14]!, expected_assists: r[15]!, detail: r[16]!,
      };
    }),
  };
}

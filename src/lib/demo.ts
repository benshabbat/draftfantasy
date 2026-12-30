import * as D from "./demo-data";
import { RULES } from "./rules";
import type { NewsItem, Pos, RawBundle, RawExplain, RawFixture, RawFixtureStat, RawHistory, RawStats } from "./types";

const rows = (s: string, sep: string | RegExp) => s.split(sep).map((r) => r.split("|"));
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
    minutes: D.MINUTES[Number(r[0])]?.[0], starts: D.MINUTES[Number(r[0])]?.[1],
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
    transactions: rows(D.MOVES, "~").map((r) => ({
      id: Number(r[0]), entry: Number(r[1]), element_out: Number(r[2]), element_in: Number(r[3]), kind: r[4]!, result: "a", added: r[5]!,
    })),
    setPieces: Object.fromEntries(
      D.SET_PIECES.split(" ").map((r) => {
        const [id, v] = r.split(":") as [string, string];
        const [corners, freeKicks, penalties] = v.split(",").map((n) => Number(n) || undefined);
        return [Number(id), { corners, freeKicks, penalties }];
      }),
    ),
    picks: Object.fromEntries(entries.map((e) => [e.entry_id, { picks: e.squad.map((element, i) => ({ element, position: i + 1 })) }])),
  };
}

/** פירוט ניקוד לפי החוקים. באתר האמיתי הוא מגיע מוכן מ-FPL. */
function explain(s: Partial<RawStats>, type: Pos): RawExplain[number][0] {
  const lines: [string, number, number][] = [
    ["minutes", s.minutes ?? 0, (s.minutes ?? 0) >= RULES.fullGame ? 2 : 1],
    ["goals_scored", s.goals_scored ?? 0, (s.goals_scored ?? 0) * RULES.goal[type]],
    ["assists", s.assists ?? 0, (s.assists ?? 0) * RULES.assist],
    ["saves", s.saves ?? 0, Math.floor((s.saves ?? 0) / 3)],
    ["goals_conceded", s.goals_conceded ?? 0, type <= 2 ? -Math.floor((s.goals_conceded ?? 0) / 2) : 0],
    ["yellow_cards", s.yellow_cards ?? 0, -(s.yellow_cards ?? 0)],
    ["bonus", s.bonus ?? 0, s.bonus ?? 0],
  ];
  return lines.filter(([, , pts]) => pts !== 0).map(([stat, value, points]) => ({ name: stat, stat, value, points }));
}

export const demoNews = (): Omit<NewsItem, "players">[] =>
  D.NEWS.map(([sourceId, source, title, url, at]) => ({ id: url, sourceId, source, title, url, at }));

export const demoHistory = (id: number): RawHistory => ({
  history: id !== D.HISTORY_PLAYER ? [] : rows(D.HISTORY, "~").map((r) => {
    const [event, minutes, starts, total_points, goals_scored, assists, clean_sheets, bonus, defensive_contribution] = r.slice(0, 9).map(Number) as number[];
    return {
      event: event!, minutes: minutes!, starts: starts!, total_points: total_points!, goals_scored: goals_scored!, assists: assists!, clean_sheets: clean_sheets!,
      bonus: bonus!, defensive_contribution: defensive_contribution!, saves: 0, expected_goals: r[9]!, expected_assists: r[10]!, detail: r[11]!,
    };
  }),
});

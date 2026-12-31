import { recentGames } from "@/lib/player/role";
import { dutiesByPlayer } from "@/lib/player/set-pieces";
import type { Phase, PlayerLive, Pos, RawBundle, RawFixture } from "@/lib/types";

export const phaseOf = (f: RawFixture): Exclude<Phase, "none"> =>
  f.finished || f.finished_provisional ? "done" : f.started ? "live" : "pre";

/** מה שמשותף לשחקנים ולמשחקים: מי בכל קבוצה, הדקה של כל משחק, ושחקן לפי מספר. כל שחקן נבנה פעם אחת. */
export function playerBook(raw: RawBundle) {
  const { bootstrap, live, ownership } = raw;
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
  const recent = recentGames(raw);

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
      newsAt: e?.news ? e.news_added ?? null : null,
      form: Number(e?.form ?? 0),
      total: e?.total_points ?? 0,
      seasonMinutes: e?.minutes ?? null,
      starts: e?.starts ?? null,
      recent: e ? recent(e) : null,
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

  return { player, short, minutes, teams, own, elements };
}

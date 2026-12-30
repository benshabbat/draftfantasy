import "server-only";
import { ESPN_API } from "./config";
import { espnTeam } from "./crests";
import { cached, fetchJson, SEC } from "./http";
import { readLineup, type RawRoster } from "./match-lineup";
import { expectedGoals, isFreeKickShot, readDefence, readShooters, readStats, STAT_KEYS, type RawComment, type RawTeamStats } from "./match-stats";
import { withPenalties, type RawCommentary } from "./penalties";
import { readTimeline, type RawKeyEvent } from "./timeline";
import type { Lineups, RawBundle, RawFixture, Stats, Timelines } from "./types";

interface RawScoreboard { events?: { id: string; competitions: { competitors: { homeAway: string; team: { id: string } }[] }[] }[] }

/** מספרי המשחקים ב-ESPN ביום אחד, לפי "בית-חוץ" */
const matchIds = (day: string) =>
  cached<Map<string, string>>(`espn:${day}`, 60 * 60 * SEC, async () => {
    const board = await fetchJson<RawScoreboard>(`${ESPN_API}/scoreboard?dates=${day}`, 6 * SEC);
    return new Map((board.events ?? []).map((e) => {
      const team = (side: string) => e.competitions[0]?.competitors.find((c) => c.homeAway === side)?.team.id;
      return [`${team("home")}-${team("away")}`, e.id];
    }));
  });

interface Summary { events: RawKeyEvent[]; rosters: RawRoster[]; teams: RawTeamStats[]; freeKicks: RawComment[] }

/** התשובה גדולה, אז שומרים ממנה רק את האירועים, ההרכבים והנתונים */
const summary = (id: string, ttl: number) =>
  cached<Summary>(`espn:match:${id}`, ttl * SEC, async () => {
    const s = await fetchJson<{ keyEvents?: RawKeyEvent[]; rosters?: RawRoster[]; boxscore?: { teams?: (RawTeamStats & { team: { displayName?: string } })[] }; commentary?: RawCommentary[] }>(`${ESPN_API}/summary?event=${id}`, 8 * SEC);
    return {
      events: withPenalties(s.keyEvents ?? [], s.commentary ?? [], (s.boxscore?.teams ?? []).map(({ team }) => ({ id: team.id, displayName: team.displayName ?? "" })).filter((t) => t.displayName)),
      freeKicks: (s.commentary ?? []).flatMap(({ text = "", play }) => { const who = play?.participants?.[0]?.athlete.displayName; return who && isFreeKickShot(text) ? [{ text, who }] : []; }),
      teams: (s.boxscore?.teams ?? []).map((t) => ({ team: { id: t.team.id }, statistics: t.statistics?.filter((x) => STAT_KEYS.has(x.name)).map(({ name, displayValue }) => ({ name, displayValue })) })),
      rosters: (s.rosters ?? []).map((r) => ({
        team: { id: r.team.id }, formation: r.formation,
        roster: r.roster?.map((p) => ({ starter: p.starter, jersey: p.jersey, formationPlace: p.formationPlace, athlete: { displayName: p.athlete.displayName }, position: { abbreviation: p.position?.abbreviation }, stats: p.stats?.filter((x) => x.name === "totalShots" || x.name === "shotsOnTarget").map(({ name, value }) => ({ name, value })) })),
      })),
    };
  });

/** ההרכבים מתפרסמים כ-75 דקות לפני הבעיטה, אז מתחילים לחפש קצת קודם */
const EARLY = 90 * 60 * SEC;

/** תוספת בלבד: משחק שלא נטען חסר כאן, והעמוד מציג את מה ש-FPL נותן. */
export async function loadMatches(raw: RawBundle, now = Date.now()): Promise<{ timelines: Timelines; lineups: Lineups; stats: Stats }> {
  const code = new Map(raw.bootstrap.teams.map((t) => [t.id, espnTeam(t.short_name)]));
  const espnId = (team: number) => code.get(team);
  const timelines: Timelines = {};
  const lineups: Lineups = {};
  const stats: Stats = {};
  const load = async (f: RawFixture) => {
    const ids = await matchIds(f.kickoff_time.slice(0, 10).replaceAll("-", ""));
    const id = ids.get(`${espnId(f.team_h)}-${espnId(f.team_a)}`);
    if (!id) return;
    const { events, rosters, teams, freeKicks } = await summary(id, f.finished || f.finished_provisional ? 180 : f.started ? 25 : 60);
    const lineup = readLineup(rosters, f, raw.bootstrap.elements, espnId);
    if (lineup) lineups[f.id] = lineup;
    if (!f.started) return;
    timelines[f.id] = readTimeline(events, f, raw.bootstrap.elements, espnId);
    const list = readStats(teams, f, espnId, { h: expectedGoals(raw, f.team_h), a: expectedGoals(raw, f.team_a) });
    if (list.length) stats[f.id] = { teams: list, shooters: readShooters(rosters, freeKicks, f, raw.bootstrap.elements, espnId), defence: readDefence(raw, f) };
  };
  await Promise.all(raw.live.fixtures.filter((f) => f.started || Date.parse(f.kickoff_time) - now <= EARLY).map((f) =>
    load(f).catch((err: unknown) => console.error("[espn]", err))));
  return { timelines, lineups, stats };
}

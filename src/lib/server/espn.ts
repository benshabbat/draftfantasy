import "server-only";
import { ESPN_API } from "@/lib/config";
import { espnTeam } from "@/lib/crests";
import { withDecisions, type RawCommentary } from "@/lib/match/decisions";
import { readLineup, type RawRoster } from "@/lib/match/match-lineup";
import { expectedGoals, isFreeKickShot, readDefence, readShooters, readStats, STAT_KEYS, type RawComment, type RawTeamStats } from "@/lib/match/match-stats";
import { squadOf, type Shots } from "@/lib/match/recap";
import { findPlayer, readTimeline, type RawKeyEvent } from "@/lib/match/timeline";
import { spotOf, type Spot } from "@/lib/player/spots";
import type { Lineups, RawBootstrap, RawBundle, RawFixture, RawLive, Stats, Timelines } from "@/lib/types";
import { cached, fetchJson, SEC } from "./http";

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

interface Summary { events: RawKeyEvent[]; rosters: RawRoster[]; teams: RawTeamStats[]; freeKicks: RawComment[]; created: string[] }

/** התשובה גדולה, אז שומרים ממנה רק את האירועים, ההרכבים והנתונים */
const summary = (id: string, ttl: number) =>
  cached<Summary>(`espn:match:${id}`, ttl * SEC, async () => {
    const s = await fetchJson<{ keyEvents?: RawKeyEvent[]; rosters?: RawRoster[]; boxscore?: { teams?: (RawTeamStats & { team: { displayName?: string } })[] }; commentary?: RawCommentary[] }>(`${ESPN_API}/summary?event=${id}`, 8 * SEC);
    return {
      events: withDecisions(s.keyEvents ?? [], s.commentary ?? [], (s.boxscore?.teams ?? []).map(({ team }) => ({ id: team.id, displayName: team.displayName ?? "" })).filter((t) => t.displayName)),
      freeKicks: (s.commentary ?? []).flatMap(({ text = "", play }) => { const who = play?.participants?.[0]?.athlete.displayName; return who && isFreeKickShot(text) ? [{ text, who }] : []; }),
      // מי מסר לפני כל בעיטה, גם כשלא נכנס שער
      created: (s.commentary ?? []).flatMap(({ text = "", play }) => { const who = play?.participants?.[1]?.athlete.displayName; return who && /^(Attempt|Goal!)/.test(text) && text.includes("Assisted by") ? [who] : []; }),
      teams: (s.boxscore?.teams ?? []).map((t) => ({ team: { id: t.team.id }, statistics: t.statistics?.filter((x) => STAT_KEYS.has(x.name)).map(({ name, displayValue }) => ({ name, displayValue })) })),
      rosters: (s.rosters ?? []).map((r) => ({
        team: { id: r.team.id }, formation: r.formation,
        roster: r.roster?.map((p) => ({ starter: p.starter, jersey: p.jersey, formationPlace: p.formationPlace, athlete: { displayName: p.athlete.displayName }, position: { abbreviation: p.position?.abbreviation }, stats: p.stats?.filter((x) => x.name === "totalShots" || x.name === "shotsOnTarget").map(({ name, value }) => ({ name, value })) })),
      })),
    };
  });

const matchId = async (f: RawFixture, espnId: (team: number) => number | undefined) =>
  (await matchIds(f.kickoff_time.slice(0, 10).replaceAll("-", ""))).get(`${espnId(f.team_h)}-${espnId(f.team_a)}`);

/** בעיטות ויצירת מצבים של כל השחקנים במחזור. missing: בכמה משחקים לא היו נתונים. */
export async function loadShots(live: RawLive, { teams, elements }: Pick<RawBootstrap, "teams" | "elements">): Promise<{ shots: Record<number, Shots>; missing: number }> {
  const code = new Map(teams.map((t) => [t.id, espnTeam(t.short_name)]));
  const shots: Record<number, Shots> = {};
  let missing = 0;
  await Promise.all(live.fixtures.filter((f) => f.started).map(async (f) => {
    try {
      const id = await matchId(f, (t) => code.get(t));
      if (!id) throw new Error(`no match ${f.id}`);
      const { rosters, created } = await summary(id, f.finished ? 60 * 60 : f.finished_provisional ? 180 : 25);
      let any = false;
      for (const side of ["h", "a"] as const) {
        const squad = squadOf(live, elements, f, side);
        for (const p of rosters.find((r) => Number(r.team.id) === code.get(side === "h" ? f.team_h : f.team_a))?.roster ?? []) {
          const name = p.athlete.displayName;
          const stat = (key: string) => p.stats?.find((s) => s.name === key)?.value ?? 0;
          const made = { shots: stat("totalShots"), onTarget: stat("shotsOnTarget"), created: created.filter((n) => n === name).length };
          if (!made.shots && !made.created) continue;
          any = true;
          const who = findPlayer(name, squad);
          if (who === null) continue;
          const sum = (shots[who] ??= { shots: 0, onTarget: 0, created: 0 });
          sum.shots += made.shots; sum.onTarget += made.onTarget; sum.created += made.created;
        }
      }
      if (!any) missing++;
    } catch (err) {
      console.error("[recap]", err);
      missing++;
    }
  }));
  return { shots, missing };
}

/** באיזה תפקיד פתח כל שחקן במחזור. משחק שלא נטען פשוט חסר. */
export async function loadSpots(live: RawLive, { teams, elements }: Pick<RawBootstrap, "teams" | "elements">): Promise<[id: number, spot: Spot][]> {
  const code = new Map(teams.map((t) => [t.id, espnTeam(t.short_name)]));
  const games = await Promise.all(live.fixtures.filter((f) => f.started).map(async (f) => {
    try {
      const id = await matchId(f, (t) => code.get(t));
      if (!id) return [];
      const { rosters } = await summary(id, f.finished ? 60 * 60 : 180);
      return (["h", "a"] as const).flatMap((side) => {
        const squad = squadOf(live, elements, f, side);
        const r = rosters.find((x) => Number(x.team.id) === code.get(side === "h" ? f.team_h : f.team_a));
        return (r?.roster ?? []).filter((p) => p.starter).flatMap((p): [number, Spot][] => {
          const spot = spotOf(p.position?.abbreviation?.toUpperCase() ?? "", r?.formation ?? "");
          const who = spot && findPlayer(p.athlete.displayName, squad);
          return who ? [[who, spot]] : [];
        });
      });
    } catch (err) {
      console.error("[spots]", err);
      return [];
    }
  }));
  return games.flat();
}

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
    const id = await matchId(f, espnId);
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

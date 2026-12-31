import "server-only";
import { ESPN_API } from "@/lib/config";
import { isOver, SIDES, teamAt } from "@/lib/league/raw";
import { withDecisions, type RawCommentary } from "@/lib/match/decisions";
import { espnIds, ofTeam, type EspnId } from "@/lib/match/espn-teams";
import { posOf, readLineup, type RawRoster, type RawRosterPlayer } from "@/lib/match/match-lineup";
import { expectedGoals, isFreeKickShot, readDefence, readShooters, readStats, shotsOf, STAT_KEYS, type RawComment, type RawTeamStats } from "@/lib/match/match-stats";
import { squadOf, type Shots } from "@/lib/match/recap";
import { findPlayer, readTimeline, type RawKeyEvent } from "@/lib/match/timeline";
import { spotOf, type Spot } from "@/lib/player/spots";
import { HOUR, MINUTE, SEC } from "@/lib/time";
import type { Lineups, RawBootstrap, RawBundle, RawFixture, RawLive, Stats, Timelines } from "@/lib/types";
import { cached, fetchJson } from "./http";

interface RawScoreboard { events?: { id: string; competitions: { competitors: { homeAway: string; team: { id: string } }[] }[] }[] }

/** מספרי המשחקים ב-ESPN ביום אחד, לפי "בית-חוץ" */
const matchIds = (day: string) =>
  cached<Map<string, string>>(`espn:${day}`, HOUR, async () => {
    const board = await fetchJson<RawScoreboard>(`${ESPN_API}/scoreboard?dates=${day}`, 6 * SEC);
    return new Map((board.events ?? []).map((e) => {
      const team = (side: string) => e.competitions[0]?.competitors.find((c) => c.homeAway === side)?.team.id;
      return [`${team("home")}-${team("away")}`, e.id];
    }));
  });

interface Summary { events: RawKeyEvent[]; rosters: RawRoster[]; teams: RawTeamStats[]; freeKicks: RawComment[]; created: string[] }

/** התשובה גדולה, אז שומרים ממנה רק את האירועים, ההרכבים והנתונים */
const summary = (id: string, ttl: number) =>
  cached<Summary>(`espn:match:${id}`, ttl, async () => {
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

const matchId = async (f: RawFixture, espnId: EspnId) =>
  (await matchIds(f.kickoff_time.slice(0, 10).replaceAll("-", ""))).get(`${espnId(f.team_h)}-${espnId(f.team_a)}`);

interface TeamSheet { players: RawRosterPlayer[]; formation: string; created: string[]; find: (name: string) => number | null }
type Names = Pick<RawBootstrap, "teams" | "elements">;
/** שתי הקבוצות בכל משחק שהתחיל, לפי הרישום של ESPN. find מזהה שחקן בסגל של אותו משחק. משחק שלא נמצא או לא נטען: null. */
function teamSheets(name: string, live: RawLive, b: Names, ttl: (f: RawFixture) => number): Promise<(TeamSheet[] | null)[]> {
  const espnId = espnIds(b);
  return Promise.all(live.fixtures.filter((f) => f.started).map(async (f) => {
    try {
      const id = await matchId(f, espnId);
      if (!id) throw new Error(`no match ${f.id}`);
      const { rosters, created } = await summary(id, ttl(f));
      return SIDES.map((side) => {
        const sheet = ofTeam(rosters, espnId, teamAt(f, side));
        const squad = squadOf(live, b.elements, f, side);
        return { players: sheet?.roster ?? [], formation: sheet?.formation ?? "", created, find: (who: string) => findPlayer(who, squad) };
      });
    } catch (err) {
      console.error(`[${name}]`, err);
      return null;
    }
  }));
}

/** בעיטות ויצירת מצבים של כל השחקנים במחזור. missing: בכמה משחקים לא היו נתונים. */
export async function loadShots(live: RawLive, b: Names): Promise<{ shots: Record<number, Shots>; missing: number }> {
  const shots: Record<number, Shots> = {};
  let missing = 0;
  for (const sheets of await teamSheets("recap", live, b, (f) => (f.finished ? HOUR : isOver(f) ? 3 * MINUTE : 25 * SEC))) {
    let any = false;
    for (const { players, created, find } of sheets ?? []) {
      for (const p of players) {
        const name = p.athlete.displayName;
        const made = { ...shotsOf(p), created: created.filter((n) => n === name).length };
        if (!made.shots && !made.created) continue;
        any = true;
        const who = find(name);
        if (who === null) continue;
        const sum = (shots[who] ??= { shots: 0, onTarget: 0, created: 0 });
        sum.shots += made.shots; sum.onTarget += made.onTarget; sum.created += made.created;
      }
    }
    if (!any) missing++;
  }
  return { shots, missing };
}

/** באיזה תפקיד פתח כל שחקן במחזור. משחק שלא נטען פשוט חסר. */
export async function loadSpots(live: RawLive, b: Names): Promise<[id: number, spot: Spot][]> {
  const games = await teamSheets("spots", live, b, (f) => (f.finished ? HOUR : 3 * MINUTE));
  return games.flatMap((sheets) => sheets ?? []).flatMap(({ players, formation, find }) =>
    players.filter((p) => p.starter).flatMap((p): [number, Spot][] => {
      const spot = spotOf(posOf(p), formation);
      const who = spot && find(p.athlete.displayName);
      return who ? [[who, spot]] : [];
    }));
}

/** ההרכבים מתפרסמים כ-75 דקות לפני הבעיטה, אז מתחילים לחפש קצת קודם */
const EARLY = 90 * MINUTE;

/** תוספת בלבד: משחק שלא נטען חסר כאן, והעמוד מציג את מה ש-FPL נותן. */
export async function loadMatches(raw: RawBundle, now = Date.now()): Promise<{ timelines: Timelines; lineups: Lineups; stats: Stats }> {
  const espnId = espnIds(raw.bootstrap);
  const timelines: Timelines = {};
  const lineups: Lineups = {};
  const stats: Stats = {};
  const load = async (f: RawFixture) => {
    const id = await matchId(f, espnId);
    if (!id) return;
    const { events, rosters, teams, freeKicks } = await summary(id, isOver(f) ? 3 * MINUTE : f.started ? 25 * SEC : MINUTE);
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

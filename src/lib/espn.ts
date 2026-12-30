import "server-only";
import { ESPN_API } from "./config";
import { espnTeam } from "./crests";
import { cached, fetchJson, SEC } from "./http";
import { readTimeline, type RawKeyEvent } from "./timeline";
import type { RawBundle, RawFixture, Timelines } from "./types";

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

/** התשובה גדולה, אז שומרים ממנה רק את האירועים */
const keyEvents = (id: string, over: boolean) =>
  cached<RawKeyEvent[]>(`espn:match:${id}`, (over ? 180 : 25) * SEC, async () =>
    (await fetchJson<{ keyEvents?: RawKeyEvent[] }>(`${ESPN_API}/summary?event=${id}`, 8 * SEC)).keyEvents ?? []);

/** תוספת בלבד: משחק שלא נטען חסר כאן, והעמוד מציג את מה ש-FPL נותן. */
export async function loadTimelines(raw: RawBundle): Promise<Timelines> {
  const code = new Map(raw.bootstrap.teams.map((t) => [t.id, espnTeam(t.short_name)]));
  const load = async (f: RawFixture) => {
    const ids = await matchIds(f.kickoff_time.slice(0, 10).replaceAll("-", ""));
    const id = ids.get(`${code.get(f.team_h)}-${code.get(f.team_a)}`);
    if (!id) return null;
    const events = await keyEvents(id, f.finished || f.finished_provisional);
    return [f.id, readTimeline(events, f, raw.bootstrap.elements, (team) => code.get(team))] as const;
  };
  const all = await Promise.all(raw.live.fixtures.filter((f) => f.started).map((f) =>
    load(f).catch((err: unknown) => { console.error("[espn]", err); return null; })));
  return Object.fromEntries(all.filter((x) => x !== null));
}

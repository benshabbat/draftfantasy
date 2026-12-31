/** האם הוא פותח קבוע. קודם לפי המשחקים האחרונים, כי סך העונה מטעה אחרי פציעה או מעבר. */
import { isOver } from "@/lib/league/raw";
import { sumOf } from "@/lib/math";
import type { PlayerLive, RawBundle, RawElement, RawLive, RecentGame, RecentRound } from "@/lib/types";

export const RECENT_ROUNDS = 5;

/** מה ששומרים ממחזור שנגמר: מי שיחק כמה, ואילו קבוצות שיחקו */
export function roundOf(gw: number, live: RawLive): RecentRound {
  return {
    gw,
    teams: live.fixtures.filter(isOver).flatMap((f) => [f.team_h, f.team_a]),
    players: Object.fromEntries(Object.entries(live.elements).map(([id, { stats }]) => [id, [stats.minutes ?? 0, stats.starts ?? 0]])),
  };
}

/** חמשת המשחקים האחרונים של הקבוצה, מהישן לחדש. null כשאין נתונים. */
export function recentGames(raw: RawBundle): (e: RawElement) => RecentGame[] | null {
  const rounds = [...(raw.recent ?? []), roundOf(raw.game.current_event ?? 0, raw.live)].sort((a, b) => a.gw - b.gw);
  return (e) => {
    if (!raw.recent?.length) return null;
    return rounds.flatMap((r) => {
      // מי שחסר במחזור עוד לא היה אז בליגה, וזה לא אומר שישב בחוץ
      const played = r.players[e.id];
      return played && r.teams.includes(e.team) ? [{ gw: r.gw, minutes: played[0], started: played[1] > 0 }] : [];
    }).slice(-RECENT_ROUNDS);
  };
}

export type RoleId = "regular" | "rotation" | "bench" | "unused";
export interface Role { id: RoleId; label: string; /** כמה פתח לאחרונה, במילים */ detail: string }

const LABEL: Record<RoleId, string> = { regular: "פותח קבוע", rotation: "פותח לסירוגין", bench: "בעיקר מהספסל", unused: "לא משחק לאחרונה" };

export function roleOf(p: Pick<PlayerLive, "recent">): Role | null {
  const games = p.recent;
  // ממשחק או שניים אי אפשר לדעת אם הוא קבוע
  if (!games || games.length < 3) return null;
  const starts = games.filter((g) => g.started).length;
  const played = games.filter((g) => g.minutes > 0).length;
  const last = games.slice(-3);
  const settled = last.length === 3 && last.every((g) => g.started);
  const missed = games.length - 1 - games.findLastIndex((g) => g.minutes > 0);

  const id: RoleId = !played || missed >= 3 ? "unused" : settled || starts >= games.length * 0.8 ? "regular" : starts >= 2 ? "rotation" : "bench";
  const count = settled && starts < games.length * 0.8 ? "פתח ב-3 האחרונים ברצף" : starts === games.length ? `פתח בכל ${starts} האחרונים` : `פתח ב-${starts} מ-${games.length} האחרונים`;
  const gap = played && missed ? (missed === 1 ? ", לא שיחק באחרון" : `, לא שיחק ב-${missed} האחרונים`) : "";
  return { id, label: LABEL[id], detail: played ? count + gap : `לא שיחק ב-${games.length} האחרונים` };
}

/** איך היה במשחק אחד */
export const partIn = (g: RecentGame): { on: "start" | "sub" | undefined; text: string } =>
  g.started ? { on: "start", text: "פתח" } : g.minutes ? { on: "sub", text: "נכנס" } : { on: undefined, text: "לא שיחק" };

/** חלק הדקות שהוא משחק עכשיו, 0 עד 1 */
export const recentShare = (games: RecentGame[]) => Math.min(1, sumOf(games, (g) => g.minutes) / (games.length * 90));

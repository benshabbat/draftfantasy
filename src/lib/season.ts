import { RULES } from "./rules";
import type { PlayerGame, Pos, RawHistory } from "./types";

export const readHistory = (raw: RawHistory): PlayerGame[] =>
  raw.history.map((h) => {
    const [opponent = "?", venue = "", score = ""] = h.detail.split(" ");
    return {
      gw: h.event, opponent, home: venue === "(H)", score, minutes: h.minutes, started: h.starts > 0, points: h.total_points,
      goals: h.goals_scored, assists: h.assists, cleanSheet: h.clean_sheets, bonus: h.bonus, saves: h.saves,
      defActions: h.defensive_contribution, xg: Number(h.expected_goals), xa: Number(h.expected_assists),
    };
  });

const sum = (games: PlayerGame[], pick: (g: PlayerGame) => number) => games.reduce((n, g) => n + pick(g), 0);
const mean = (games: PlayerGame[]) => (games.length ? sum(games, (g) => g.points) / games.length : 0);

/** סיכום העונה. הממוצעים רק על משחקים שהוא שיחק בהם. */
export function summarize(games: PlayerGame[], type: Pos) {
  const played = games.filter((g) => g.minutes > 0);
  return {
    played: played.length,
    starts: played.filter((g) => g.started).length,
    minutes: sum(played, (g) => g.minutes),
    goals: sum(played, (g) => g.goals),
    assists: sum(played, (g) => g.assists),
    cleanSheets: sum(played, (g) => g.cleanSheet),
    bonus: sum(played, (g) => g.bonus),
    saves: sum(played, (g) => g.saves),
    xg: sum(played, (g) => g.xg),
    xa: sum(played, (g) => g.xa),
    /** בכמה משחקים קיבל את הנקודות על פעולות הגנה */
    defHits: type === 1 ? 0 : played.filter((g) => g.defActions >= RULES.defActions[type]).length,
    average: mean(played),
    last5: mean(played.slice(-5)),
    home: mean(played.filter((g) => g.home)),
    away: mean(played.filter((g) => !g.home)),
  };
}
export type Season = ReturnType<typeof summarize>;

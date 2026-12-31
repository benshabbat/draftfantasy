import { count } from "@/lib/format";
import { meanOf, sumOf } from "@/lib/math";
import { RECENT_ROUNDS } from "@/lib/player/role";
import type { PlayerGame, PointsLine, Pos, RawBootstrap, RawHistory, Upcoming } from "@/lib/types";
import { shortNames } from "./raw";
import { RULES } from "./rules";
import { teamStrength, upcoming } from "./strength";

export const readHistory = (raw: RawHistory): PlayerGame[] =>
  raw.history.map((h) => {
    const [opponent = "?", venue = "", score = ""] = h.detail.split(" ");
    return {
      gw: h.event, opponent, home: venue === "(H)", score, minutes: h.minutes, started: h.starts > 0, points: h.total_points,
      goals: h.goals_scored, assists: h.assists, cleanSheet: h.clean_sheets, bonus: h.bonus, saves: h.saves,
      defActions: h.defensive_contribution, conceded: h.goals_conceded, yellow: h.yellow_cards, red: h.red_cards, ownGoals: h.own_goals,
      penSaved: h.penalties_saved, penMissed: h.penalties_missed, bps: h.bps,
      tackles: h.tackles, recoveries: h.recoveries, clearances: h.clearances_blocks_interceptions, xg: Number(h.expected_goals), xa: Number(h.expected_assists),
    };
  });

export function readSchedule(raw: RawHistory, b: RawBootstrap): Upcoming[] {
  const strength = teamStrength(b);
  const short = shortNames(b);
  return raw.fixtures.flatMap((f) => (f.event === null ? [] : [upcoming(strength, short, f.event, f.opponent, f.is_home, f.kickoff_time)]));
}

export type Result = "win" | "draw" | "loss";
/** התוצאה נכתבת תמיד מארחת-אורחת */
export function resultOf(g: PlayerGame): Result | null {
  const [h, a] = g.score.split("-").map(Number);
  if (h === undefined || a === undefined || Number.isNaN(h + a)) return null;
  const diff = g.home ? h - a : a - h;
  return diff > 0 ? "win" : diff < 0 ? "loss" : "draw";
}

/** סיכום העונה. הממוצעים רק על משחקים שהוא שיחק בהם. */
export function summarize(games: PlayerGame[], type: Pos) {
  const played = games.filter((g) => g.minutes > 0);
  const sum = (pick: (g: PlayerGame) => number) => sumOf(played, pick);
  const mean = (list: PlayerGame[]) => meanOf(list, (g) => g.points);
  const minutes = sum((g) => g.minutes);
  return {
    played: played.length,
    starts: played.filter((g) => g.started).length,
    minutes,
    goals: sum((g) => g.goals),
    assists: sum((g) => g.assists),
    cleanSheets: sum((g) => g.cleanSheet),
    bonus: sum((g) => g.bonus),
    saves: sum((g) => g.saves),
    xg: sum((g) => g.xg),
    xa: sum((g) => g.xa),
    /** בכמה משחקים קיבל את הנקודות על פעולות הגנה */
    defHits: type === 1 ? 0 : played.filter((g) => g.defActions >= RULES.defActions[type]).length,
    per90: (sum((g) => g.points) / Math.max(1, minutes)) * 90,
    average: mean(played),
    last5: mean(played.slice(-RECENT_ROUNDS)),
    home: mean(played.filter((g) => g.home)),
    away: mean(played.filter((g) => !g.home)),
  };
}
export type Season = ReturnType<typeof summarize>;

/** ממספר הנקודות הזה המשחק מסומן כטוב */
export const HIGH = 6;
export const isHigh = (g: Pick<PlayerGame, "points">) => g.points >= HIGH;
/** מי שלא שיחק לא קיבל אפס, אין לו ניקוד */
export const shownPoints = (g: Pick<PlayerGame, "points" | "minutes">) => (g.minutes ? g.points : "–");

type Scored = Pick<PlayerGame,
  "minutes" | "goals" | "assists" | "cleanSheet" | "conceded" | "saves" | "penSaved" | "penMissed" | "ownGoals" | "yellow" | "red" | "defActions" | "bonus">;

/** ממה הגיע הניקוד, לפי החוקים. בלי שורות של אפס. */
export function pointsOf(g: Scored, type: Pos): PointsLine[] {
  const need = RULES.defActions[type];
  const lines: [stat: string, value: number, points: number][] = [
    ["minutes", g.minutes, g.minutes >= RULES.fullGame ? 2 : g.minutes > 0 ? 1 : 0],
    ["goals_scored", g.goals, g.goals * RULES.goal[type]],
    ["assists", g.assists, g.assists * RULES.assist],
    ["clean_sheets", g.cleanSheet, g.cleanSheet * RULES.cleanSheet[type]],
    ["saves", g.saves, type === 1 ? Math.floor(g.saves / 3) : 0],
    ["penalties_saved", g.penSaved, g.penSaved * RULES.penSaved],
    ["defensive_contribution", g.defActions, need > 0 && g.defActions >= need ? RULES.defPoints : 0],
    ["goals_conceded", g.conceded, type <= 2 ? -Math.floor(g.conceded / 2) : 0],
    ["yellow_cards", g.yellow, g.yellow * RULES.yellow],
    ["red_cards", g.red, g.red * RULES.red],
    ["own_goals", g.ownGoals, g.ownGoals * RULES.ownGoal],
    ["penalties_missed", g.penMissed, g.penMissed * RULES.penMissed],
    ["bonus", g.bonus, g.bonus],
  ];
  return lines.filter(([, , points]) => points !== 0).map(([stat, value, points]) => ({ stat, value, points }));
}

/** טקסט באנגלית ומספרים בתוך משפט בעברית, בלי שיתהפכו או יישברו */
const ltr = (s: string) => `\u2066${s.replaceAll(" ", "\u00a0")}\u2069`;

/** מה הוא עשה במשחק, במשפטים קצרים. רק ממה שהמספרים באמת אומרים. */
export function storyOf(g: PlayerGame, type: Pos): string[] {
  if (!g.minutes) return ["לא שיחק."];
  const out = [
    g.started ? (g.minutes >= 90 ? "שיחק את כל המשחק." : `פתח בהרכב ושיחק ${g.minutes} דקות.`) : `נכנס מהספסל ושיחק ${count(g.minutes, "דקה אחת", "דקות")}.`,
  ];
  const add = (when: boolean, text: string) => { if (when) out.push(text); };

  add(g.goals > 0, `כבש ${count(g.goals, "שער", "שערים")}${g.xg < 0.2 * g.goals ? `, ממצבים קשים (${ltr(`xG ${g.xg.toFixed(2)}`)})` : ""}.`);
  add(g.assists > 0, `בישל ${count(g.assists, "שער", "שערים")}.`);
  add(!g.goals && g.xg >= 0.5, `הגיע למצבים טובים (${ltr(`xG ${g.xg.toFixed(2)}`)}) ולא כבש.`);
  add(!g.assists && g.xa >= 0.4, `יצר מצבים טובים לאחרים (${ltr(`xA ${g.xa.toFixed(2)}`)}), בלי בישול.`);
  add(type >= 3 && g.minutes >= RULES.fullGame && !g.goals && !g.assists && g.xg < 0.15 && g.xa < 0.15, `כמעט לא היה מסוכן (${ltr(`xG ${g.xg.toFixed(2)}, xA ${g.xa.toFixed(2)}`)}).`);
  add(g.penMissed > 0, "החמיץ פנדל.");
  add(g.penSaved > 0, `עצר ${count(g.penSaved, "פנדל", "פנדלים")}.`);
  add(type === 1 && g.saves > 0, `${count(g.saves, "הצלה אחת", "הצלות")}.`);
  add(type <= 3 && g.cleanSheet > 0, "הקבוצה שמרה על שער נקי.");
  add(type <= 2 && g.conceded > 0, `הקבוצה ספגה ${count(g.conceded, "שער אחד", "שערים")} כשהיה על הדשא.`);

  const need = RULES.defActions[type];
  if (need && g.defActions) {
    // חילוצי כדור נספרים רק לקשרים ולחלוצים
    const parts = [
      g.tackles && count(g.tackles, "תיקול", "תיקולים"),
      g.clearances && count(g.clearances, "הרחקה, חסימה או חטיפה", "הרחקות, חסימות וחטיפות"),
      type >= 3 && g.recoveries && count(g.recoveries, "חילוץ כדור", "חילוצי כדור"),
    ].filter(Boolean).join(", ");
    const left = need - g.defActions;
    const reward = left <= 0 ? `, ולכן קיבל ${RULES.defPoints} נקודות` : left <= 3 ? `. ${left === 1 ? "חסרה לו אחת" : `חסרו לו ${left}`} ל-${RULES.defPoints} נקודות` : "";
    out.push(`${count(g.defActions, "פעולת הגנה אחת", "פעולות הגנה")}${parts ? ` (${parts})` : ""}${reward}.`);
  }
  add(g.ownGoals > 0, "כבש שער עצמי.");
  add(g.red > 0, "הורחק.");
  add(!g.red && g.yellow > 0, "ספג כרטיס צהוב.");
  add(g.bonus > 0, `קיבל ${count(g.bonus, "נקודת בונוס אחת", "נקודות בונוס")}, בין הטובים במשחק.`);
  return out;
}

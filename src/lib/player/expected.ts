/** כמה נקודות צפוי שחקן להביא במשחק אחד, לפי הסטטיסטיקה שלו ושל היריבה. */
import { RULES } from "@/lib/league/rules";
import { teamChances } from "@/lib/league/strength";
import { sumOf } from "@/lib/math";
import type { Parts, Pos, RawBootstrap, RawElement, RecentGame, Upcoming } from "@/lib/types";

/** כמה משחקים של שחקן ממוצע בעמדה מוסיפים לכל אחד, כדי ששער אחד בעשר דקות לא יעשה אותו כוכב */
const PRIOR = 4;
/** בבית יש כל כך הרבה יותר מצבים, ובחוץ פחות */
const HOME = 0.08;
/** החלק מהמשחק שמחליף משחק */
const CAMEO = 0.2;
/** דקות של מי שפותח, עד שיש לו מספיק משחקים משלו */
const USUAL = { minutes: 80, games: 2 };
/** כמה פעולות ההגנה של שחקן משתנות ממשחק למשחק */
const SPREAD = 2;

const STATS = {
  xg: (e) => Number(e.expected_goals ?? 0),
  xa: (e) => Number(e.expected_assists ?? 0),
  actions: (e) => e.defensive_contribution ?? 0,
  saves: (e) => e.saves ?? 0,
  bonus: (e) => e.bonus ?? 0,
  yellow: (e) => e.yellow_cards ?? 0,
} satisfies Record<string, (e: RawElement) => number>;
type Stat = keyof typeof STATS;
type Rates = Record<Stat, number>;
const ratesOf = (pick: (k: Stat) => number) => Object.fromEntries((Object.keys(STATS) as Stat[]).map((k) => [k, pick(k)])) as Rates;
const fullGames = (e: RawElement) => (e.minutes ?? 0) / 90;

/** מה שהוא עשה העונה, ל-90 דקות */
export const per90 = (e: RawElement): Rates => ratesOf((k) => STATS[k](e) / Math.max(1e-9, fullGames(e)));

export interface Expected {
  /** הנקודות אם הוא פותח, ואם הוא נכנס מהספסל */
  full: number;
  cameo: number;
  parts: Parts;
  /** הסיכוי לשער נקי */
  shutout: number;
  /** xG למשחק של היריבה: כמה היא מייצרת וכמה היא נותנת */
  rival: { made: number; given: number };
  /** כמה מצבים צפויים לו, וכמה צפויים נגדו, ביחס למשחק ממוצע בליגה */
  open: number;
  danger: number;
}

/**
 * נבדק על מחזורים 7 עד 18: מי שקיבל תחזית של 2 נק' הביא בממוצע 2.1, של 3 הביא 3.1 ושל 4.5 הביא 4.8.
 * recent: המשחקים האחרונים, כדי לדעת כמה דקות הוא משחק כשהוא פותח.
 */
export function expecter(b: RawBootstrap, recent: (e: RawElement) => RecentGame[] | null) {
  const { made, given, average } = teamChances(b);
  const idOf = new Map(b.teams.map((t) => [t.short_name, t.id]));
  const averages = new Map(([1, 2, 3, 4] as Pos[]).map((pos) => {
    const line = b.elements.filter((e) => e.element_type === pos);
    const games = Math.max(1, sumOf(line, fullGames));
    return [pos, ratesOf((k) => sumOf(line, STATS[k]) / games)] as const;
  }));
  /** שחקן ממוצע בעמדה, ל-90 דקות */
  const typical = (e: RawElement) => averages.get(e.element_type as Pos)!;

  const inGame = (e: RawElement, u: Upcoming): Expected => {
    const pos = e.element_type as Pos;
    const rate = ratesOf((k) => (STATS[k](e) + PRIOR * typical(e)[k]) / (fullGames(e) + PRIOR));
    const venue = u.home ? HOME : -HOME;
    const id = idOf.get(u.opponent) ?? -1;
    const rival = { made: made[id] ?? average, given: given[id] ?? average };

    const open = (rival.given / average) * (1 + venue);
    const danger = (rival.made / average) * (1 - venue);
    const against = danger * (given[e.team] ?? average);
    const shutout = Math.exp(-against);
    const need = RULES.defActions[pos];
    const parts: Parts = {
      attack: (rate.xg * RULES.goal[pos] + rate.xa * RULES.assist) * open,
      // נקודה יורדת על כל שני שערים שהקבוצה סופגת
      sheet: RULES.cleanSheet[pos] * shutout - (pos <= 2 ? against / 2 - (1 - Math.exp(-2 * against)) / 4 : 0),
      saves: pos === 1 ? (rate.saves / 3) * danger : 0,
      actions: need ? RULES.defPoints / (1 + Math.exp((need - rate.actions) / SPREAD)) : 0,
      bonus: rate.bonus + RULES.yellow * rate.yellow,
    };

    const starts = (recent(e) ?? []).filter((g) => g.started);
    const share = (sumOf(starts, (g) => g.minutes) + USUAL.games * USUAL.minutes) / ((starts.length + USUAL.games) * 90);
    const cameo = 1 + CAMEO * (parts.attack + parts.bonus);
    for (const k of Object.keys(parts) as (keyof Parts)[]) parts[k] *= share;
    return { full: 2 + sumOf(Object.values(parts), (x) => x), cameo, parts, shutout, rival, open, danger };
  };
  return { inGame, typical };
}

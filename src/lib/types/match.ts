import type { Phase } from "./player";

export interface MatchEvent {
  kind: "goal" | "assist" | "own" | "yellow" | "red" | "penSaved" | "penMissed";
  playerId: number;
  name: string;
  count: number;
  side: "h" | "a";
}

export type TimelineKind = "goal" | "penalty" | "own" | "penMissed" | "penGiven" | "yellow" | "red" | "secondYellow" | "sub" | "var";

/** penaltyOff: פנדל שנפסק ובוטל. noPenalty: בדיקה שהסתיימה בלי פנדל. */
export type VarCall = "noGoal" | "noPenalty" | "penaltyOff" | "noRed" | "red" | "upgraded" | "other";

/** id הוא null כשלא הצלחנו לזהות את השחקן ב-FPL */
export interface TimelineWho { id: number | null; name: string }

export interface TimelineEvent {
  id: string;
  /** שעה אמיתית, כדי לסדר אירועים מכמה משחקים */
  at: string;
  minute: string;
  kind: TimelineKind;
  /** בשער עצמי: הקבוצה שהרוויחה */
  side: "h" | "a";
  who: TimelineWho;
  /** המבשל, מי שיצא בחילוף, השוער שעצר את הפנדל, או מי שסחט אותו */
  other: TimelineWho | null;
  how: string | null;
  otherHow: string | null;
  /** מה ה-VAR החליט, רק באירוע var */
  call?: VarCall;
  /** התוצאה אחרי השער */
  score: [number, number] | null;
}

/** לפי מספר המשחק */
export type Timelines = Record<number, TimelineEvent[]>;

/** id הוא null כשלא הצלחנו לזהות את השחקן ב-FPL */
export interface LineupPlayer { id: number | null; name: string; shirt: string }

export interface LineupSide {
  /** למשל 4-2-3-1 */
  formation: string | null;
  /** השוער ראשון. בכל שורה משמאל לימין, מנקודת המבט של הקבוצה. */
  rows: LineupPlayer[][];
  bench: LineupPlayer[];
}

export interface MatchLineup { h: LineupSide; a: LineupSide }

/** לפי מספר המשחק. חסר עד שההרכבים מתפרסמים. */
export type Lineups = Record<number, MatchLineup>;

/** פעולות ההגנה של שחקן, לפי FPL. blocks: הרחקות, חסימות וחטיפות יחד. */
export interface Defence { who: TimelineWho; side: "h" | "a"; tackles: number; blocks: number; recoveries: number }

/** כמה שחקן בעט לשער. freeKicks: מתוכן, בעיטות חופשיות ישירות. */
export interface Shooter { who: TimelineWho; side: "h" | "a"; shots: number; onTarget: number; freeKicks: number }

/** נתון אחד של שתי הקבוצות, בית וחוץ */
export interface MatchStat { name: string; h: number; a: number; unit?: "%" }

/** לפי מספר המשחק. חסר עד שיש נתונים. */
export type Stats = Record<number, { teams: MatchStat[]; shooters: Shooter[]; defence: Defence[] }>;

/** start: פותח. bench: על הספסל. out: לא בסגל למשחק. */
export type XiRole = "start" | "bench" | "out";

export interface Fixture {
  id: number;
  home: string;
  away: string;
  homeName: string;
  awayName: string;
  homeScore: number | null;
  awayScore: number | null;
  kickoff: string;
  phase: Exclude<Phase, "none">;
  minute: number;
  events: MatchEvent[];
  /** שחקנים של הליגה שלנו שמשתתפים במשחק */
  owned: number[];
}

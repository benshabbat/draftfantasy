export type Pos = 1 | 2 | 3 | 4;

export type Phase = "pre" | "live" | "done" | "none";

export interface PlayerLive {
  id: number;
  /** הקוד הקבוע לתמונה, בנפרד ממספר השחקן בדראפט */
  code?: number;
  name: string;
  fullName: string;
  teamId: number;
  team: string;
  type: Pos;
  /** a זמין, d בספק, i פצוע, s מושעה, u עזב, n לא כשיר */
  status: string;
  news: string;
  /** מתי FPL עדכן את ההודעה */
  newsAt: string | null;
  form: number;
  total: number;
  /** דקות והופעות בהרכב מתחילת העונה. null רק בהדגמה, כשאין נתון. */
  seasonMinutes: number | null;
  starts: number | null;
  /** חמשת המשחקים האחרונים של הקבוצה שלו, מהישן לחדש */
  recent: RecentGame[] | null;
  ownerId: number | null;
  /** שחקן בלי בעלים שנעול עד סבב ה-waiver הבא */
  locked: boolean;
  phase: Phase;
  fixtureId: number | null;
  opponent: string;
  home: boolean;
  kickoff: string | null;
  minutes: number;
  points: number;
  goals: number;
  assists: number;
  cleanSheet: number;
  bonus: number;
  saves: number;
  yellow: number;
  red: number;
  ownGoals: number;
  penSaved: number;
  penMissed: number;
  defActions: number;
  conceded: number;
  /** עדיין על הדשא, לפי הפער בין הדקות שלו לדקת המשחק */
  onPitch: boolean;
  /** ממה מורכב הניקוד, כמו ש-FPL מפרסמים */
  breakdown: PointsLine[];
  /** כדורים נייחים */
  duties: Duty[];
}

export type DutyKind = "penalties" | "corners" | "freeKicks";

export interface Duty { kind: DutyKind; order: number; /** הבועט בפועל כרגע */ acting: boolean }

/** תור הבועטים של קבוצה, מספרי שחקנים לפי הסדר */
export interface SetPieceTeam { teamId: number; team: string; name: string; penalties: number[]; corners: number[]; freeKicks: number[] }

export interface RecentGame { gw: number; minutes: number; started: boolean }

export interface PointsLine { stat: string; value: number; points: number }

/** משחק אחד בהיסטוריה של שחקן */
export interface PlayerGame {
  gw: number; opponent: string; home: boolean; score: string;
  minutes: number; started: boolean; points: number; goals: number; assists: number; cleanSheet: number; bonus: number;
  saves: number; defActions: number; xg: number; xa: number;
  conceded: number; yellow: number; red: number; ownGoals: number; penSaved: number; penMissed: number; bps: number;
  tackles: number; recoveries: number;
  /** הרחקות, חסימות וחטיפות */
  clearances: number;
}

export interface Upcoming {
  gw: number; opponent: string; home: boolean; kickoff: string | null;
  /** כמה המשחק נוח: חיובי נוח, שלילי קשה. בנפרד לשוער והגנה ולקישור והתקפה. */
  easeDef: number; easeAtk: number;
}

/** כל מה שהחלון המלא של שחקן צריך */
export interface PlayerDetails {
  games: PlayerGame[];
  /** כל המשחקים שנשארו העונה */
  schedule: Upcoming[];
}

export type PlayerIdentity = Pick<PlayerLive, "id" | "code" | "name" | "team" | "type">;

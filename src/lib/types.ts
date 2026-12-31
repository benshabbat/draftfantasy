import type { LiveTransfer, Outsider } from "./live-transfers";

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

export type SubMark = "in" | "out" | null;

export interface Slot {
  id: number;
  /** ההרכב כפי שנשמר */
  starter: boolean;
  bench: number | null;
  /** מה צפוי לקרות אחרי החילופים האוטומטיים */
  sub: SubMark;
  /** המחליף עוד לא שיחק, אז החילוף לא ודאי */
  pending: boolean;
  /** במקום מי הוא נכנס, או מי נכנס במקומו */
  swap: number | null;
}

export interface Side {
  leagueEntryId: number;
  entryId: number;
  team: string;
  manager: string;
  isMe: boolean;
  slots: Slot[];
  /** סכום הנקודות של 11 הפותחים */
  score: number;
  /** כולל חילופים אוטומטיים צפויים */
  projected: number;
  playing: number;
  toPlay: number;
}

export interface Duel {
  id: string;
  a: Side;
  b: Side;
  finished: boolean;
}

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

export interface TableRow {
  entryId: number;
  leagueEntryId: number;
  manager: string;
  team: string;
  isMe: boolean;
  won: number;
  drawn: number;
  lost: number;
  pointsFor: number;
  pointsAgainst: number;
  total: number;
}

export interface Move {
  id: number;
  entryId: number;
  manager: string;
  isMe: boolean;
  outId: number;
  outName: string;
  inId: number;
  inName: string;
  kind: "waiver" | "free";
  at: string;
}

/** done: בוצע. taken: מישהו לקח את השחקן קודם. spare: בקשת גיבוי שכבר לא נדרשה. */
export type ClaimResult = "done" | "taken" | "spare" | "other";
/** בקשת waiver או לקיחה של שחקן פנוי, ומה יצא מזה */
export interface Claim {
  id: number;
  entryId: number;
  kind: Move["kind"];
  inId: number;
  outId: number;
  at: string;
  result: ClaimResult;
  /** ב-taken: מי לקח אותו קודם */
  takenBy: number | null;
}
/** כל מה שקרה לקראת מחזור אחד */
export interface MoveRound {
  gw: number;
  /** מתי סבב ה-waiver רץ, או ירוץ */
  waivers: string | null;
  claims: Claim[];
}

export interface Upcoming {
  gw: number; opponent: string; home: boolean; kickoff: string | null;
  /** כמה המשחק נוח: חיובי נוח, שלילי קשה. בנפרד לשוער והגנה ולקישור והתקפה. */
  easeDef: number; easeAtk: number;
}

/** מחזור שעוד לא התחיל. השחקנים של הליגה לא כאן, כי הסגלים כבר נמצאים בדפדפן. */
export interface Round {
  gw: number;
  waivers: string | null;
  deadline: string | null;
  /** היריב שלי באותו מחזור */
  opponentEntryId: number | null;
  /** kickoff ריק: עוד לא נקבע מועד */
  fixtures: (Pick<Fixture, "id" | "home" | "away" | "homeName" | "awayName"> & { kickoff: string | null })[];
}

export interface LiveState {
  demo: boolean;
  updatedAt: string;
  live: boolean;
  leagueName: string;
  gw: number;
  /** המחזור האחרון שאפשר לראות את המשחקים שלו */
  lastGw: number;
  me: number | null;
  players: Record<number, PlayerLive>;
  /** קיצור הקבוצה ב-FPL אל הקוד הקבוע של הסמל */
  teamCodes: Record<string, number | undefined>;
  managers: Record<number, { manager: string; team: string; isMe: boolean }>;
  duels: Duel[];
  fixtures: Fixture[];
  table: TableRow[];
  moves: Move[];
  freeAgents: number[];
  /** המשחקים הבאים של כל קבוצה, לפי מספר קבוצה */
  upcoming: Record<number, Upcoming[]>;
  next: { gw: number; waivers: string | null; deadline: string | null; opponent: string | null; opponentEntryId: number | null } | null;
}

export interface Recommendation {
  id: number;
  type: Pos;
  score: number;
  pros: string[];
  cons: string[];
}

/** ההכנה למחזור אחד: נגד מי אני, ומי מהפנויים כדאי. overall: הציון לשלושת המשחקים הקרובים, כדי לא לוותר על שחקן טוב בגלל שבוע אחד */
export interface RoundPicks {
  gw: number;
  rivalId: number | null;
  waivers: string | null;
  deadline: string | null;
  free: (Recommendation & { overall: number })[];
  mine: (Rated & { overall: number })[];
  rival: Rated[];
  /** המשחקים של אותו מחזור, לפי מספר קבוצה */
  games: Record<number, Upcoming[]>;
}

/** ציון של שחקן למשחק הקרוב או לכמה משחקים */
export interface Rated { id: number; type: Pos; score: number }

export interface Market {
  /** פנויים לפי עמדה, הטוב ראשון */
  recommended: Recommendation[];
  /** הציון של השחקנים שלי, כדי להציע את מי להחליף */
  mine: Rated[];
  /** הפנויים הכי טובים בכל אחד מהמחזורים הקרובים */
  byRound: RoundPicks[];
  /** נגד מי אני בכל מחזור שנשאר */
  calendar: { gw: number; rivalId: number | null }[];
  /** ציון למחזור הבא בלבד, לכל סגל בליגה לפי entry_id */
  squads: Record<number, Rated[]>;
  /** שם השחקן ברשימת המעברים, אל המספר שלו ב-FPL */
  transferIds: Record<string, number>;
  /** מה חדש אצל כל מי שבליגה, האחרון ראשון */
  updates: Update[];
  /** תור ה-waiver, הראשון בתור ראשון */
  race: RaceRow[];
  /** הבקשות והחילופים של כל הליגה לפי מחזור, המאוחר ראשון */
  rounds: MoveRound[];
  setPieces: SetPieceTeam[];
  /** פנויים שבועטים עכשיו או שניים בתור, הכי משתלם ראשון */
  freeTakers: number[];
}

export type UpdateKind = "out" | "doubt" | "back" | "left" | "transfer" | "claim" | "new";

/** עדכון אחד על שחקן */
export interface Update {
  id: string;
  kind: UpdateKind;
  playerId: number;
  ownerId: number | null;
  at: string | null;
  /** ריק כש-FPL לא פירט */
  text: string;
  source?: { name: string; url: string };
}

/** מצב הסגל של מנג'ר לקראת ה-waiver */
export interface RaceRow {
  entryId: number;
  pick: number | null;
  out: number[];
  doubt: number[];
  /** עמדות שבהן כמעט לא נשארו לו שחקנים כשירים */
  needs: Pos[];
}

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

/** כל מה שהחלון המלא של שחקן צריך */
export interface PlayerDetails {
  games: PlayerGame[];
  /** כל המשחקים שנשארו העונה */
  schedule: Upcoming[];
}

export type PlayerIdentity = Pick<PlayerLive, "id" | "code" | "name" | "team" | "type">;

export interface NewsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  sourceId: string;
  at: string | null;
  players: (PlayerIdentity & { ownerId: number | null })[];
  /** שחקנים מהכותרת שעוד לא ב-FPL */
  names?: Outsider[];
}

export interface NewsState {
  items: NewsItem[];
  transfers: LiveTransfer[];
  failed: string[];
  updatedAt: string;
}

/* ---------- צורת התשובות של FPL Draft (רק השדות שבשימוש) ---------- */

export interface RawElement {
  id: number;
  /** מספר קבוע של השחקן, זהה ב-Draft וב-FPL הרגיל */
  code?: number;
  web_name: string;
  first_name: string;
  second_name: string;
  team: number;
  element_type: number;
  status: string;
  news: string;
  form: string;
  total_points: number;
  minutes?: number;
  starts?: number;
  chance_of_playing_next_round?: number | null;
  news_added?: string | null;
  /** מתי השחקן נוסף למשחק */
  added?: string;
}
export interface Strength { attack: Record<number, number>; defence: Record<number, number> }
export interface RawTeam { id: number; code?: number; name: string; short_name: string }
export interface RawEvent { id: number; deadline_time: string; waivers_time: string; finished: boolean }
export interface RawBootstrap {
  elements: RawElement[];
  teams: RawTeam[];
  events: { current: number | null; next: number | null; data: RawEvent[] };
  /** רק בהדגמה, שבה אין את כל שחקני הליגה לחישוב */
  strength?: Strength;
  /** רק מחזורים עתידיים, לפי מספר מחזור */
  fixtures?: Record<string, RawNextFixture[]>;
}
export interface RawNextFixture { id: number; team_h: number; team_a: number; kickoff_time: string | null }
export interface RawGame { current_event: number | null; next_event: number | null }
export interface RawStats {
  minutes: number; goals_scored: number; assists: number; clean_sheets: number;
  own_goals: number; goals_conceded: number; penalties_saved: number; penalties_missed: number;
  yellow_cards: number; red_cards: number; saves: number; bonus: number;
  defensive_contribution: number; total_points: number; starts: number; expected_goals: string; expected_assists: string;
  tackles: number; clearances_blocks_interceptions: number; recoveries: number;
}
export interface RawFixtureStat { s: string; h: { element: number; value: number }[]; a: { element: number; value: number }[] }
export interface RawFixture {
  id: number; started: boolean; finished: boolean; finished_provisional: boolean;
  kickoff_time: string; minutes: number; team_h: number; team_a: number;
  team_h_score: number | null; team_a_score: number | null; stats?: RawFixtureStat[];
}
/** [[שורות ניקוד, מספר משחק], ...] */
export type RawExplain = [{ name: string; points: number; value: number; stat: string }[], number][];
export interface RawLive { elements: Record<string, { stats: Partial<RawStats>; explain?: RawExplain }>; fixtures: RawFixture[] }
export interface RawLeagueEntry { id: number; entry_id: number | null; entry_name: string; player_first_name: string; player_last_name: string; waiver_pick?: number | null }
export interface RawMatch { event: number; finished: boolean; started: boolean; league_entry_1: number; league_entry_2: number }
export interface RawStanding {
  league_entry: number; matches_won: number; matches_drawn: number; matches_lost: number;
  points_for: number; points_against: number; total: number;
}
export interface RawLeague { league: { id: number; name: string }; league_entries: RawLeagueEntry[]; matches: RawMatch[]; standings: RawStanding[] }
export interface RawOwnership { element_status: { element: number; owner: number | null; status: string }[] }
export interface RawPick { element: number; position: number }
export interface RawPicks { picks: RawPick[]; subs?: { element_in: number; element_out: number }[] }
/** רק השדות שבשימוש מתוך element-summary */
export interface RawHistory {
  history: {
    /** למשל "CRY (H) 2-0" */
    detail: string; event: number; minutes: number; starts: number; total_points: number; goals_scored: number; assists: number;
    clean_sheets: number; bonus: number; saves: number; defensive_contribution: number; expected_goals: string; expected_assists: string;
    goals_conceded: number; yellow_cards: number; red_cards: number; own_goals: number; penalties_saved: number; penalties_missed: number; bps: number;
    tackles: number; recoveries: number; clearances_blocks_interceptions: number;
  }[];
  fixtures: { event: number | null; opponent: number; is_home: boolean; kickoff_time: string | null }[];
}
export interface RawTransaction {
  id: number; entry: number; element_in: number; element_out: number;
  /** המחזור שהחילוף תקף ממנו */
  event: number;
  /** w: בקשת waiver, f: שחקן פנוי */
  kind: string;
  /** a: אושר. di: השחקן שביקשו כבר נלקח. do: מי שהיה אמור לצאת כבר יצא. */
  result: string;
  /** מתי נשלח. ב-waiver זה לפני שהסבב רץ. */
  added: string;
  /** הסדר שבו FPL עבר על הבקשות בסבב. ריק בשחקן פנוי. */
  index?: number | null;
}

/** מחזור קודם, בקיצור. לפי מספר שחקן: [דקות, פתיחות] */
export interface RecentRound { gw: number; teams: number[]; players: Record<string, [number, number]> }

export interface RawBundle {
  game: RawGame;
  bootstrap: RawBootstrap;
  league: RawLeague;
  live: RawLive;
  ownership: RawOwnership;
  transactions: RawTransaction[];
  /** לפי entry_id */
  picks: Record<number, RawPicks>;
  /** לפי מספר שחקן. חסר אם FPL הרגיל לא ענה. */
  setPieces?: Record<number, Partial<Record<DutyKind, number>>>;
  /** המחזורים שלפני הנוכחי */
  recent?: RecentRound[];
}

/** השדות שלוקחים מ-FPL הרגיל, כי ב-Draft הם ריקים */
export interface RawClassicElement {
  code: number;
  penalties_order: number | null;
  corners_and_indirect_freekicks_order: number | null;
  direct_freekicks_order: number | null;
}

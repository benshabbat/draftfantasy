import type { Fixture } from "./match";
import type { PlayerLive, Upcoming } from "./player";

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
  /** סבב ה-waiver הקרוב שעוד לא רץ */
  waiver: { gw: number; at: string } | null;
}

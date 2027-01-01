import type { MoveRound } from "./league";
import type { Pos, SetPieceTeam, Upcoming } from "./player";

export interface Recommendation {
  id: number;
  type: Pos;
  score: number;
  pros: string[];
  cons: string[];
  /** נעול, והסבב של המחזור הבא כבר רץ: אפשר לבקש אותו רק בסבב שאחריו */
  later: boolean;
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

/** סיבה אחת לציון: בעד, נגד, או סתם עובדה */
export interface Reason { text: string; tone: "pro" | "con" | "plain" }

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
  /** למה כל שחקן שלי קיבל את הציון שלו למחזור הבא */
  reasons: Record<number, Reason[]>;
  /** שם השחקן ברשימת המעברים, אל המספר שלו ב-FPL */
  transferIds: Record<string, number>;
  /** מה חדש אצל כל מי שבליגה. פצועים וספקות קודם: שלי, של היריב הבא, ואז כל השאר. בכל חלק האחרון ראשון. */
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

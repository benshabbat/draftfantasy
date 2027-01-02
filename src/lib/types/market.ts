import type { MoveRound } from "./league";
import type { Pos, SetPieceTeam, Upcoming } from "./player";
import type { Source } from "./transfers";

export interface Recommendation {
  id: number;
  type: Pos;
  score: number;
  pros: string[];
  cons: string[];
  /** נעול, והסבב של המחזור הבא כבר רץ: אפשר לבקש אותו רק בסבב שאחריו */
  later: boolean;
  /** דווח שהוא עלול לעזוב את הליגה. הוא נשאר ברשימה עם האזהרה, אבל לא מוצע כחילוף. */
  leaving: boolean;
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

/** ציון של שחקן. למחזור אחד אלה הנקודות שהוא צפוי להביא (ראו expected.ts), ולכמה משחקים זה ציון להשוואה. */
export interface Rated { id: number; type: Pos; score: number }

/** סיבה אחת: בעד, נגד, או סתם עובדה */
export interface Reason { text: string; tone: "pro" | "con" | "plain" }

/** ממה באות הנקודות הצפויות של מי שפותח, מעבר לשתיים על הדקות */
export interface Parts { attack: number; sheet: number; saves: number; actions: number; bonus: number }

/** למה שחקן שלי פותח או יושב: הסיכוי שיפתח, מה אומרות החדשות ומה אומרים המספרים */
export interface Case {
  start: number;
  parts: Parts;
  news: (Reason & { sources?: Source[] })[];
  numbers: Reason[];
}

/** האם הוא צפוי לפתוח לפי החדשות. doubt: הדיווחים חלוקים, או שזה תלוי במישהו אחר. */
export type Starts = "yes" | "doubt" | "no";
/** מי צפוי לפתוח במחזור אחד, לפי דיווחים על ההרכבים. at: מתי זה נבדק. */
export interface TeamNews {
  gw: number;
  at: string;
  players: { id: number; starts: Starts; text: string; sources: Source[] }[];
}

export interface Market {
  /** פנויים לפי עמדה, הטוב ראשון */
  recommended: Recommendation[];
  /** הציון של השחקנים שלי, כדי להציע את מי להחליף */
  mine: Rated[];
  /** הפנויים הכי טובים בכל אחד מהמחזורים הקרובים */
  byRound: RoundPicks[];
  /** נגד מי אני בכל מחזור שנשאר */
  calendar: { gw: number; rivalId: number | null }[];
  /** הנקודות הצפויות במחזור הבא בלבד, לכל סגל בליגה לפי entry_id */
  squads: Record<number, Rated[]>;
  /** למה כל שחקן שלי פותח או יושב במחזור הבא */
  cases: Record<number, Case>;
  /** מתי נבדק מי צפוי לפתוח במחזור הבא. null: אין עליו חדשות, ואז קובעים המשחקים האחרונים. */
  newsAt: string | null;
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

import type { PlayerIdentity, Pos } from "./player";

export type Stage = "official" | "agreed" | "talks" | "wants_out" | "for_sale" | "interest" | "unlikely" | "stays";

/** המזהים של תמונת השחקן באתרים אחרים */
export interface PhotoIds {
  espn?: number;
  fotmob?: number;
  url?: string;
}

export interface Source { name: string; url: string }

/** מעבר שנחקר, או שנוסף לבד (ראו live-transfers.ts). in: מגיע מחוץ לליגה, move: כבר בליגה ועשוי לעזוב או לעבור קבוצה. */
export interface Transfer {
  dir: "in" | "move";
  name: string;
  photos?: PhotoIds;
  /** מילים מהשם, באותיות קטנות ובלי סימנים. כולן צריכות להופיע בכותרת, או בשם שלו ב-FPL. */
  find: string;
  /** קיצור של קבוצה מהליגה כמו ב-FPL, או שם של קבוצה מחוץ לליגה */
  from: string;
  /** null כשלא ידוע לאן, או כשהוא נשאר */
  to: string | null;
  /** רק למי שעוד לא ב-FPL */
  type?: Pos;
  stage: Stage;
  /** מתי ההסבר נבדק, אם זה אחרי הבדיקה של כל הרשימה (UPDATED) */
  checked?: string;
  note: string;
  /** מה זה אומר לדראפט */
  draft: string;
  source: Source;
  /** מקורות נוספים, מהחשוב לפחות חשוב */
  more?: Source[];
}

/** שחקן מכותרת שעוד לא ב-FPL, אחרי שנמצא ב-ESPN */
export interface Outsider { espn: number; name: string; team: string; type: Pos }

export interface LiveTransfer extends Transfer {
  /** המספר ב-FPL, אם הוא כבר שם */
  id: number | null;
  /** מה עודכן לבד: fpl אישר מעבר, כותרות שינו את השלב, או שהכרטיס כולו נוסף מהכותרות */
  auto: "fpl" | "headlines" | "new" | null;
  /** השלב שנכתב במחקר, אם השתנה מאז */
  was?: Stage;
  /** מתי ההסבר נבדק. ריק בכרטיס שנוסף לבד */
  noted?: string;
  /** מתי זה עודכן */
  at: string;
}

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

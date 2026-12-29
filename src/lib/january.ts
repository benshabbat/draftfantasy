/**
 * מי צפוי להגיע לליגה האנגלית בחלון ינואר, מחוץ לליגה.
 * רשימה שנכתבה ידנית אחרי תחקיר. כל עוד לא חתם, זו הערכה לפי הדיווחים ולא עובדה.
 * לעדכון: משנים פריט כאן ואת UPDATED. כותרות חדשות על כל שחקן נוספות לבד מעמוד החדשות.
 */
import type { Pos } from "./types";

export const WINDOW = { opens: "2027-01-01T00:00:00Z", closes: "2027-02-01T23:00:00Z" } as const;
export const UPDATED = "2026-12-29";

export type ArrivalStage = "agreed" | "advanced" | "interest" | "unlikely";

export const STAGE_NAME: Record<ArrivalStage, string> = {
  agreed: "צפוי להגיע", advanced: "במגעים", interest: "עניין", unlikely: "פחות סביר",
};

export interface Arrival {
  name: string;
  /** מה מחפשים בכותרות, באותיות קטנות ובלי סימנים */
  keywords: string[];
  from: string;
  /** קיצור הקבוצה, כמו ב-FPL */
  to: string;
  type: Pos;
  stage: ArrivalStage;
  note: string;
  /** מה זה אומר לדראפט */
  draft: string;
  source: { name: string; url: string };
}

export const ARRIVALS: Arrival[] = [
  {
    name: "Djylian N'Guessan", keywords: ["guessan"], from: "Saint-Étienne", to: "LIV", type: 4, stage: "agreed",
    note: "בן 18, היה מושאל לברסט. לפי The Athletic הוא צפוי להצטרף בינואר, והפרטים עוד נסגרים.",
    draft: "צפוי להתחיל בנוער עד גיל 21 ולקבל דקות מעטות. לא כדאי לתפוס עליו מקום.",
    source: { name: "TEAMtalk", url: "https://www.teamtalk.com/liverpool/french-striker-heading-anfield-january-deal-fully-agreed" },
  },
  {
    name: "Lamine Camara", keywords: ["lamine camara", "camara"], from: "Monaco", to: "LIV", type: 3, stage: "advanced",
    note: "Romano אומר שליברפול עובדים על העסקה. לפי TEAMtalk יש הסכמה כללית עם השחקן, אבל קודם צריך למכור.",
    draft: "קשר אחורי: בעיקר נקודות מפעולות הגנה, פחות משערים.",
    source: { name: "Football365", url: "https://www.football365.com/news/liverpool-agreement-marquee-january-signing-reds-double-sale-59m-arrival" },
  },
  {
    name: "Roberto Fernández", keywords: ["roberto fernandez", "espanyol"], from: "Espanyol", to: "EVE", type: 4, stage: "advanced",
    note: "היעד המרכזי של Everton בחוד. גם ארסנל בתמונה. הקבוצה הנוכחית מוכנה לשחרר רק תמורת סעיף השחרור.",
    draft: "ב-Everton יש לו סיכוי להיות חלוץ ראשון. הכי מעניין ברשימה אם זה נסגר.",
    source: { name: "Yahoo Sports", url: "https://sports.yahoo.com/soccer/articles/everton-settle-priority-striker-target-145456633.html" },
  },
  {
    name: "Antonio Nusa", keywords: ["nusa"], from: "RB Leipzig", to: "ARS", type: 3, stage: "interest",
    note: "ארסנל מובילה את המרוץ לפי Romano, אבל המחיר מעל 100 מיליון פאונד והיא לא ממהרת.",
    draft: "קשר כנף התקפי. שווה מעקב, כי אם יגיע יש לו תקרה גבוהה.",
    source: { name: "Football365", url: "https://football365.com/news/five-reasons-arsenal-cancel-antonio-nusa-transfer-january-revealed-agreement" },
  },
  {
    name: "Jarell Quansah", keywords: ["quansah"], from: "Leverkusen", to: "CHE", type: 2, stage: "interest",
    note: "צ'לסי רוצה אותו, וגם מנצ'סטר יונייטד מתעניינת.",
    draft: "בלם. שווה רק אם יפתח קבוע.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    name: "Ruben Loftus-Cheek", keywords: ["loftus-cheek"], from: "Milan", to: "COV", type: 3, stage: "interest",
    note: "הוזכר כאפשרות לקובנטרי בקישור. בעדיפות ראשונה הם מחפשים חלוץ מנוסה.",
    draft: "ישחק הרבה אם יגיע, בקבוצה שמבקיעה מעט.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    name: "Mohamed Simakan", keywords: ["simakan"], from: "Al-Nassr", to: "MUN", type: 2, stage: "unlikely",
    note: "יונייטד פנתה, אבל לפי Romano בסעודיה לא מוכנים להשאיל אותו בינואר.",
    draft: "אין מה לחכות לו.",
    source: { name: "Football365", url: "https://www.football365.com/news/man-utd-romano-reveals-decision-simakan-joining-red-devils-striker-solution" },
  },
  {
    name: "Ivan Toney", keywords: ["toney"], from: "Al-Ahli", to: "MUN", type: 4, stage: "unlikely",
    note: "דיווחים מקשרים אותו ליונייטד, אבל בסוף נובמבר הוא עצמו הכחיש חזרה בינואר. דיווח מאוחר יותר טוען שהוא דווקא פתוח לזה.",
    draft: "אם יפתיע ויגיע, הוא יעד waiver ראשון.",
    source: { name: "Tribuna", url: "https://tribuna.com/en/news/2026-11-30-ivan-toney-shuts-down-january-transfer-links-amid-premier-league-interest/" },
  },
];

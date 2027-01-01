/** מי יכול לשחק, ומה כתוב בהודעה של FPL, בעברית. */
import { statusName } from "@/lib/format";
import type { UpdateKind } from "@/lib/types";

/** a זמין, d בספק, i פצוע, s מושעה, u עזב, n לא כשיר למשחק הקרוב */
export const canPlay = (status: string) => status === "a" || status === "d";
/** עדכון שאומר שהוא לא משחק, או שלא בטוח. זה מה שדורש טיפול, אז הוא תמיד למעלה. */
export const isInjury = (u: { kind: UpdateKind }) => u.kind === "out" || u.kind === "doubt";

const PARTS: Record<string, string> = {
  thigh: "בירך", hamstring: "בשריר הירך האחורי", knee: "בברך", ankle: "בקרסול", calf: "בשוק", groin: "במפשעה", achilles: "בגיד אכילס",
  back: "בגב", shoulder: "בכתף", foot: "בכף הרגל", hip: "באגן", muscle: "בשריר", head: "בראש", leg: "ברגל", toe: "בבוהן", wrist: "בפרק היד",
  hand: "ביד", arm: "בזרוע", rib: "בצלעות", chest: "בחזה", neck: "בצוואר", quad: "בשריר הירך", quadriceps: "בשריר הירך", eye: "בעין", heel: "בעקב",
};
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** התאריך שבו FPL מצפה שיחזור. month מתחיל מאפס. */
function backDate(news: string): { day: number; month: number } | null {
  const m = news.match(/(?:expected back|until|back on) (\d{1,2}) ([a-z]{3})/i);
  const month = m ? MONTHS.indexOf(m[2]!.toLowerCase()) : -1;
  return m && month >= 0 ? { day: Number(m[1]), month } : null;
}

/** "Has joined AC Milan on loan for the rest of the season" */
export function joinedClub(news: string): Availability["joined"] {
  const m = /^has joined\s+(.+?)(?:\s+(permanently|on (?:a )?(?:\S+ )?loan)\b.*|\s+until\b.*|\.|$)/i.exec(news);
  return m ? { club: m[1]!.trim(), loan: /loan$/i.test(m[2] ?? "") } : null;
}

/** האם פצוע או מושעה אמור לחזור לפני המשחק, לפי התאריך של FPL. החודש הוא הקרוב למשחק, כדי שדצמבר וינואר לא יתבלבלו. */
export function isBack(e: { news: string }, kickoff: string | null): boolean {
  const date = backDate(e.news);
  if (!date || !kickoff) return false;
  const game = Date.parse(kickoff);
  const year = new Date(game).getUTCFullYear();
  const back = [year - 1, year, year + 1].map((y) => Date.UTC(y, date.month, date.day)).sort((a, b) => Math.abs(a - game) - Math.abs(b - game))[0]!;
  return back <= game;
}

function reasonOf(text: string): string | null {
  const t = text.toLowerCase();
  if (t.startsWith("knock")) return "חבלה";
  if (t.includes("concussion")) return "זעזוע מוח";
  if (t.includes("illness") || t.startsWith("ill")) return "מחלה";
  if (t.includes("suspend")) return "מושעה";
  if (t.includes("lack of match fitness")) return "חוסר כושר משחק";
  if (t.startsWith("unspecified injury")) return "פציעה, לא פורסם איזו";
  const part = t.match(/^([a-z]+) (injury|problem|strain)/)?.[1];
  return part ? (PARTS[part] ? `פציעה ${PARTS[part]}` : null) : null;
}

export interface Availability {
  /** משפט בעברית, או ההודעה המקורית אם לא הצלחנו להבין אותה */
  text: string;
  translated: boolean;
  /** יום וחודש, למשל 2.1 */
  back: string | null;
  /** הודעה רשמית של FPL שהשחקן עבר קבוצה */
  joined: { club: string; loan: boolean } | null;
}

export function readAvailability(news: string): Availability {
  const joined = joinedClub(news);
  if (joined) return { text: `${joined.loan ? "עבר בהשאלה" : "עבר"} ל-\u2068${joined.club}\u2069`, translated: true, back: null, joined };
  const date = backDate(news);
  const back = date ? `${date.day}.${date.month + 1}` : null;
  const reason = reasonOf(news);
  const chance = news.match(/(\d{1,3})% chance/)?.[1];
  const when = back ? `צפוי לחזור ב-${back}` : chance ? `${chance}% סיכוי לשחק` : /unknown return/i.test(news) ? "לא ידוע מתי יחזור" : null;
  const text = [reason, when].filter(Boolean).join(", ");
  // בלי הסיבה עדיף להראות את המקור, כדי לא להעלים מידע
  return reason ? { text, translated: true, back, joined: null } : { text: news, translated: false, back, joined: null };
}

/** למה הוא לא משחק: מה ש-FPL כתב, או רק המצב שלו */
export const whyOut = (p: { news: string; status: string }) => readAvailability(p.news).text || statusName(p.status);

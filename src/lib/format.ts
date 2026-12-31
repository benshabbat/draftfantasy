const TZ = "Asia/Jerusalem";
const time = new Intl.DateTimeFormat("he-IL", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const clock = new Intl.DateTimeFormat("he-IL", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: TZ });
const day = new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "numeric", timeZone: TZ });
const key = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TZ });

export const fmtTime = (iso: string) => time.format(new Date(iso));
export const fmtClock = (iso: string) => clock.format(new Date(iso));
export const fmtDay = (iso: string) => day.format(new Date(iso));
export const dayKey = (iso: string) => key.format(new Date(iso));

export function fmtAgo(iso: string, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (m < 1) return "עכשיו";
  if (m < 60) return m === 1 ? "לפני דקה" : `לפני ${m} דקות`;
  const h = Math.round(m / 60);
  if (h < 24) return h === 1 ? "לפני שעה" : h === 2 ? "לפני שעתיים" : `לפני ${h} שעות`;
  const d = Math.round(h / 24);
  return d === 1 ? "אתמול" : d === 2 ? "לפני יומיים" : `לפני ${d} ימים`;
}

/** כמה זמן נשאר, או null כשהמועד עבר */
export function fmtIn(iso: string, now = Date.now()): string | null {
  const m = Math.floor((Date.parse(iso) - now) / 60_000);
  if (!(m >= 0)) return null;
  if (m < 60) return m <= 1 ? "עוד דקה" : `עוד ${m} דקות`;
  const h = Math.floor(m / 60);
  if (h < 48) return h === 1 ? "עוד שעה" : h === 2 ? "עוד שעתיים" : `עוד ${h} שעות`;
  const d = Math.floor(h / 24);
  return d === 2 ? "עוד יומיים" : `עוד ${d} ימים`;
}

export const POS_NAME = { 1: "שוער", 2: "מגן", 3: "קשר", 4: "חלוץ" } as const;

export const XI_NAME = { start: "פותח", bench: "בספסל", out: "לא בסגל" } as const;

export const STATUS_NAME: Record<string, string> = {
  d: "בספק", i: "פצוע", s: "מושעה", u: "לא בליגה", n: "לא יכול לשחק במשחק הקרוב",
};

export const STAT_NAME: Record<string, string> = {
  minutes: "דקות משחק", goals_scored: "שערים", assists: "בישולים", clean_sheets: "שער נקי", goals_conceded: "ספיגות", own_goals: "שער עצמי",
  penalties_saved: "עצירת פנדל", penalties_missed: "החמצת פנדל", yellow_cards: "כרטיס צהוב", red_cards: "כרטיס אדום", saves: "הצלות",
  bonus: "בונוס", defensive_contribution: "פעולות הגנה",
};

/** מספר עם סימן, במינוס אמיתי ולא במקף */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

import { fold } from "@/lib/text";
import type { LiveTransfer, NewsItem, Pos, RawBootstrap, RawElement, Signing } from "@/lib/types";
import { clubsIn, isDone, isPremier, namesIn } from "./headlines";
import { SQUADS_BEFORE } from "./squads-before";

/** הכותרות של כל שחקן שנחתם, החדשה ראשונה */
const newest = (list: NewsItem[]) => [...list].sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
const sourceOf = (i: NewsItem | undefined) => i && { name: i.source, url: i.url, title: i.title };

/**
 * כל מי שחתם בקבוצה מהליגה בחלון הזה.
 * מאושר: FPL מציג אותו בקבוצה אחרת מזו שהיה בה לפני החלון, או שהוא לא היה שם בכלל. זה תופס גם מי שאף אחד לא כתב עליו.
 * בכותרות: כותרת אחת שמדברת על חתימה שנסגרה, עוד לפני ש-FPL עדכן.
 */
export function findSignings(items: NewsItem[], bootstrap: Pick<RawBootstrap, "elements" | "teams">, transfers: LiveTransfer[], before = SQUADS_BEFORE): Signing[] {
  const short = new Map(bootstrap.teams.map((t) => [t.id, t.short_name]));
  const was = new Map(Object.entries(before).flatMap(([team, codes]) => codes.map((c) => [c, team] as const)));
  const teams = new Set(short.values());
  const full = (e: RawElement) => `${e.first_name} ${e.second_name}`.trim();

  const official = bootstrap.elements.flatMap((e): Signing[] => {
    const to = short.get(e.team) ?? "";
    // בלי קוד קבוע (בהדגמה) אין למה להשוות
    if (!e.code || e.status === "u" || was.get(e.code) === to) return [];
    const known = transfers.find((t) => t.id === e.id);
    // לפי הזיהוי, ואם השם נפוץ או שהכותרת קדמה ל-FPL, לפי השם המלא
    const names = [full(e), e.web_name.includes(" ") ? e.web_name : full(e)].map(fold);
    const last = newest(items.filter((i) => i.players.some((p) => p.id === e.id) || names.some((n) => fold(i.title).includes(n))))[0];
    const from = was.get(e.code) ?? (known?.dir === "in" ? known.from : null);
    return [{
      key: `fpl-${e.code}-${to}`, id: e.id, name: full(e), from, to, type: e.element_type as Pos, official: true,
      // מי שהופיע פתאום בלי אף כותרת הוא בדרך כלל שחקן נוער
      unsure: from === null && !known && !last, at: was.has(e.code) ? last?.at ?? null : e.added ?? null,
      source: sourceOf(last) ?? known?.source,
    }];
  });

  const done = new Set(official.map((s) => s.id));
  const words = official.map((s) => new Set(fold(s.name).split(/[^a-z]+/)));
  const groups = new Map<string, Signing>();
  for (const i of newest(items)) {
    if (!isDone(i.title) || i.players.length + (i.names?.length ?? 0) > 1) continue;
    const p = i.players[0]; const o = i.names?.[0];
    const guess = p || o ? [] : namesIn(i.title);
    const name = p?.name ?? o?.name ?? (guess.length === 1 ? guess[0]! : null);
    if (!name || (p && done.has(p.id))) continue;
    // כבר אושר תחת השם שלו ב-FPL
    if (!p && words.some((w) => fold(name).split(/[^a-z]+/).every((x) => w.has(x)))) continue;
    const from = p?.team ?? o?.team ?? null;
    const clubs = clubsIn(i.title).filter((c) => c.team !== from && isPremier(c.team) && teams.has(c.team));
    const to = (clubs.find((c) => c.direct) ?? clubs[0])?.team;
    if (!to) continue;
    const key = `news-${fold(name)}-${to}`;
    if (!groups.has(key)) groups.set(key, { key, id: p?.id ?? null, name, from, to, type: p?.type ?? o?.type ?? null, official: false, unsure: false, at: i.at, source: sourceOf(i) });
  }
  return [...groups.values(), ...official].sort((a, b) => Number(a.unsure) - Number(b.unsure) || (b.at ?? "").localeCompare(a.at ?? ""));
}

/** מה שעוד לא ראיתי. שחקן נוער שנוסף בשקט לא מצדיק התראה. */
export const unseen = (list: Signing[], seen: string[]) => list.filter((s) => !s.unsure && !seen.includes(s.key));

import { UPDATED, WINDOW, TRANSFERS } from "./january";
import { clubsIn, isPremier, readStage } from "./headlines";
import { fold } from "./text";
import { sameName, track, transferFor, type Stage, type Transfer } from "./transfers";
import type { NewsItem, Pos, RawBootstrap, RawElement } from "./types";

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

const DAY = 24 * 3600_000;
const FRESH = 3 * DAY;
/** אחרי שבוע בלי מחקר ובלי אף כותרת, עניין כבר לא נחשב פעיל */
const STALE = 7 * DAY;

const time = (i: NewsItem) => (i.at ? Date.parse(i.at) : 0);
/** כותרת על שחקן אחד בלבד. כשיש כמה, אי אפשר לדעת על מי מהם מדובר. */
const isSolo = (i: NewsItem) => i.players.length + (i.names?.length ?? 0) <= 1;

/** השלב שרוב הכותרות מסכימות עליו, ובשוויון האחרונה. פחות משתי כותרות לא מספיקות. */
export function consensus(items: NewsItem[]): { stage: Stage; count: number } | null {
  const votes = new Map<Stage, number>();
  for (const i of [...items].sort((a, b) => time(b) - time(a)).slice(0, 6)) {
    const s = readStage(i.title);
    if (s) votes.set(s, (votes.get(s) ?? 0) + 1);
  }
  const [stage, count] = [...votes].sort((a, b) => b[1] - a[1])[0] ?? [];
  const total = [...votes.values()].reduce((a, b) => a + b, 0);
  if (!stage || !count || total < 2) return null;
  // כל כותרת אומרת משהו אחר: בטוח רק שיש עניין, ורק אם אף אחת לא שוללת
  if (count < 2) return votes.has("unlikely") || votes.has("stays") ? null : { stage: "interest", count: total };
  return { stage, count };
}

/** לאן, לפי הכותרות: יעד מפורש קודם, אחר כך הקבוצה שחוזרת הכי הרבה */
export function destination(items: NewsItem[], from: string, only: (team: string) => boolean = () => true): { team: string; votes: number } | null {
  const votes = new Map<string, number>();
  for (const i of items) {
    if (["unlikely", "stays"].includes(readStage(i.title) ?? "")) continue;
    const clubs = clubsIn(i.title).filter((c) => c.team !== from && only(c.team));
    const pick = clubs.filter((c) => c.direct);
    for (const team of new Set((pick.length ? pick : clubs).map((c) => c.team))) votes.set(team, (votes.get(team) ?? 0) + (pick.length ? 2 : 1));
  }
  const [team, n] = [...votes].sort((a, b) => b[1] - a[1])[0] ?? [];
  return team && n ? { team, votes: n } : null;
}

/** "Has joined AC Milan on loan for the rest of the season" */
export const joined = (news: string) => /^has joined\s+(.+?)(?:\s+permanently|\s+on (?:a )?(?:\S+ )?loan|\s+until|\.|$)/i.exec(news)?.[1]?.trim() ?? null;
const clubName = (text: string) => clubsIn(text)[0]?.team ?? text;

/**
 * הרשימה החיה: מה שנחקר, מתוקן לפי FPL והכותרות, ומי שנוסף לבד.
 * רק FPL קובע "רשמי". כותרות מגיעות לכל היותר ל"סוכם".
 */
export function liveTransfers(items: NewsItem[], bootstrap: Pick<RawBootstrap, "elements" | "teams">, now: number): LiveTransfer[] {
  const short = new Map(bootstrap.teams.map((t) => [t.id, t.short_name]));
  const named = (e: RawElement) => ({ name: e.web_name, fullName: `${e.first_name} ${e.second_name}`, team: short.get(e.team) ?? "" });
  const fresh = items.filter((i) => time(i) > now - FRESH);
  const known = new Map<string, RawElement>();
  for (const e of bootstrap.elements) { const t = transferFor(named(e)); if (t && !known.has(t.name)) known.set(t.name, e); }

  const out = TRANSFERS.map((t): LiveTransfer => {
    const e = known.get(t.name)
      // מי שהגיע מחוץ לליגה: FPL מוסיף אותו כשהוא חותם
      ?? (t.dir === "in" ? bootstrap.elements.find((x) => x.status !== "u" && (x.added ?? "") >= UPDATED && sameName(t.find, named(x))) : undefined);
    const noted = t.checked ?? UPDATED;
    const base = { ...t, id: e?.id ?? null, auto: null, noted, at: noted };
    if (e) {
      const team = short.get(e.team)!;
      const left = e.status === "u" ? joined(e.news) : null;
      const to = left ? clubName(left) : t.dir === "in" || team !== t.from ? team : null;
      if (to) return { ...base, stage: "official", to, auto: "fpl", at: e.news_added ?? e.added ?? base.at };
    }
    if (t.stage === "official") return base;

    const all = track(t, e?.id ?? null, fresh, now).headlines.filter(isSolo);
    const since = all.filter((i) => time(i) > Date.parse(noted));
    const said = consensus(since);
    const goal = destination(since, t.from, t.dir === "in" ? isPremier : undefined);
    const to = goal && goal.votes >= 2 ? goal.team : t.to;
    // "עניין" הוא המעט שכותרת אומרת, אז הוא לא מבטל שלב מתקדם יותר
    const moved = said && said.stage !== t.stage && !(said.stage === "interest" && !["unlikely", "stays"].includes(t.stage));
    if (moved || to !== t.to) return { ...base, to, stage: moved ? said.stage : t.stage, was: moved ? t.stage : undefined, auto: "headlines", at: since[0]!.at! };
    if (!all.length && items.length && now - Date.parse(noted) > STALE && (t.stage === "interest" || t.stage === "talks")) return { ...base, stage: "unlikely", was: t.stage, auto: "headlines", at: new Date(now).toISOString() };
    return base;
  });

  // מי שעזב את הליגה בחלון הזה, ומישהו שיחק איתו
  const have = new Set(out.flatMap((t) => t.id ?? []));
  for (const e of bootstrap.elements) {
    const club = e.status === "u" && !have.has(e.id) && e.total_points > 0 && (e.news_added ?? "") >= WINDOW.opens.slice(0, 10) ? joined(e.news) : null;
    if (club) { have.add(e.id); out.push(card({ id: e.id, name: named(e).fullName, from: named(e).team, to: clubName(club), stage: "official", auto: "fpl", at: e.news_added! })); }
  }

  // שחקנים מהכותרות שעוד לא ברשימה
  const groups = new Map<string, { person: { id: number | null; out?: Outsider; name: string; from: string }; list: NewsItem[] }>();
  for (const i of fresh.filter(isSolo)) {
    const p = i.players[0]; const o = i.names?.[0];
    if (p ? have.has(p.id) : !o || out.some((t) => sameName(t.find, { name: o.name, fullName: o.name }))) continue;
    const key = p ? `f${p.id}` : `e${o!.espn}`;
    const person = p ? { id: p.id, name: p.name, from: p.team } : { id: null, out: o!, name: o!.name, from: o!.team };
    (groups.get(key) ?? groups.set(key, { person, list: [] }).get(key)!).list.push(i);
  }
  for (const { person, list } of groups.values()) {
    const said = consensus(list);
    // "נשאר" ו"לא סביר" על מי שלא עקבנו אחריו הם לא חדשות
    if (!said || said.stage === "stays" || said.stage === "unlikely") continue;
    const to = destination(list, person.from, person.out ? isPremier : undefined)?.team ?? null;
    if (person.out && !to) continue;
    const last = [...list].sort((a, b) => time(b) - time(a))[0]!;
    out.push(card({ ...person, to, stage: said.stage, auto: "new", at: last.at!, type: person.out?.type, espn: person.out?.espn, count: list.length, source: { name: last.source, url: last.url } }));
  }
  return out;
}

/** כרטיס שנכתב לבד. אין בו הערכה, רק מה שידוע. */
function card(c: { id: number | null; name: string; from: string; to: string | null; stage: Stage; auto: "fpl" | "new"; at: string; type?: Pos; espn?: number; count?: number; source?: Transfer["source"] }): LiveTransfer {
  return {
    dir: c.type ? "in" : "move", name: c.name, find: fold(c.name).replace(/[^a-z]+/g, " ").trim(), from: c.from, to: c.to, type: c.type, stage: c.stage,
    photos: c.espn ? { espn: c.espn } : undefined,
    note: c.auto === "fpl" ? "FPL מאשר שהוא עזב את הליגה." : `נוסף לבד לפי ${c.count} כותרות ב-3 הימים האחרונים.`,
    draft: c.auto === "fpl" ? "מי שמחזיק בו צריך להחליף אותו." : c.type ? "עוד לא ב-FPL. אם יחתום, אפשר יהיה לבקש אותו ב-waiver." : "",
    source: c.source ?? { name: "FPL", url: "https://draft.premierleague.com/" },
    id: c.id, auto: c.auto, at: c.at,
  };
}


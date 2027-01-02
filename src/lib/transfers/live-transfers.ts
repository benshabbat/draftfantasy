import { FPL_SOURCE } from "@/lib/config";
import { sumOf } from "@/lib/math";
import { hasLeft, namedIn } from "@/lib/league/raw";
import { joinedClub } from "@/lib/player/availability";
import { fold } from "@/lib/text";
import { DAY, newestFirst } from "@/lib/time";
import type { LiveTransfer, NewsItem, Outsider, Pos, RawBootstrap, RawElement, Stage, Transfer } from "@/lib/types";
import { clubsIn, goalsIn, isPremier, readMove, readStage } from "./headlines";
import { inWindow, UPDATED, TRANSFERS } from "./january";
import { isSolo, ownersOf, recent, sameName, track, transferFor } from "./transfers";

/** אחרי שבוע בלי מחקר ובלי אף כותרת, עניין כבר לא נחשב פעיל */
const STALE = 7 * DAY;

/** מי שקיבל הכי הרבה קולות, וכמה */
const winner = <T,>(votes: Map<T, number>) => [...votes].sort((a, b) => b[1] - a[1])[0] ?? [];

/** השלב שרוב הכותרות מסכימות עליו, ובשוויון האחרונה. פחות משתי כותרות לא מספיקות. */
export function consensus(items: NewsItem[], read: (title: string) => Stage | null = readStage): { stage: Stage; count: number } | null {
  const votes = new Map<Stage, number>();
  for (const i of items.toSorted(newestFirst).slice(0, 6)) {
    const s = read(i.title);
    if (s) votes.set(s, (votes.get(s) ?? 0) + 1);
  }
  const [stage, count] = winner(votes);
  const total = sumOf([...votes.values()], (n) => n);
  if (!stage || !count || total < 2) return null;
  // כל כותרת אומרת משהו אחר: בטוח רק שיש עניין, ורק אם אף אחת לא שוללת
  if (count < 2) return votes.has("unlikely") || votes.has("stays") ? null : { stage: "interest", count: total };
  return { stage, count };
}

/** לאן, לפי הכותרות: יעד מפורש קודם, אחר כך הקבוצה שחוזרת הכי הרבה */
function destination(items: NewsItem[], own: (string | null)[], arriving: boolean): { team: string; votes: number } | null {
  const votes = new Map<string, number>();
  for (const i of items) {
    if (["unlikely", "stays"].includes(readStage(i.title) ?? "")) continue;
    const { teams, direct } = goalsIn(i.title, own);
    for (const team of teams) if (!arriving || isPremier(team)) votes.set(team, (votes.get(team) ?? 0) + (direct ? 2 : 1));
  }
  const [team, n] = winner(votes);
  return team && n ? { team, votes: n } : null;
}

/** לאן עבר מי ש-FPL כבר הודיע עליו, בשם שבו הקבוצה מופיעה ברשימה */
function joined(news: string): string | null {
  const club = joinedClub(news)?.club;
  return club ? clubsIn(club)[0]?.team ?? club : null;
}

/**
 * הרשימה החיה: מה שנחקר, מתוקן לפי FPL והכותרות, ומי שנוסף לבד.
 * רק FPL קובע "אושר". כותרות מגיעות לכל היותר ל"סוכם".
 */
export function liveTransfers(items: NewsItem[], bootstrap: Pick<RawBootstrap, "elements" | "teams">, now: number): LiveTransfer[] {
  const named = namedIn(bootstrap);
  const fresh = recent(items, now);
  const known = new Map<string, RawElement>();
  for (const e of bootstrap.elements) { const t = transferFor(named(e)); if (t && !known.has(t.name)) known.set(t.name, e); }

  const out = TRANSFERS.map((t): LiveTransfer => {
    const e = known.get(t.name)
      // מי שהגיע מחוץ לליגה: FPL מוסיף אותו כשהוא חותם
      ?? (t.dir === "in" ? bootstrap.elements.find((x) => !hasLeft(x) && (x.added ?? "") >= UPDATED && sameName(t.find, named(x))) : undefined);
    const noted = t.checked ?? UPDATED;
    const base = { ...t, id: e?.id ?? null, auto: null, noted, at: noted };
    if (e) {
      const { team } = named(e);
      const to = (hasLeft(e) ? joined(e.news) : null) ?? (t.dir === "in" || team !== t.from ? team : null);
      if (to) return { ...base, stage: "official", to, auto: "fpl", at: e.news_added ?? e.added ?? base.at };
    }
    if (t.stage === "official") return base;

    const all = track(t, e?.id ?? null, fresh, now).headlines.filter(isSolo);
    const since = all.filter((i) => i.at !== null && Date.parse(i.at) > Date.parse(noted));
    const own = ownersOf(t); const arriving = t.dir === "in";
    const said = consensus(since, (title) => readMove(title, own, arriving));
    const goal = destination(since, own, arriving);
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
    const to = hasLeft(e) && !have.has(e.id) && e.total_points > 0 && inWindow(e.news_added) ? joined(e.news) : null;
    if (to) { have.add(e.id); out.push(card({ id: e.id, name: named(e).fullName, from: named(e).team, to, stage: "official", auto: "fpl", at: e.news_added! })); }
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
    const own = ownersOf(person); const arriving = !!person.out;
    const said = consensus(list, (title) => readMove(title, own, arriving));
    // "נשאר" ו"לא סביר" על מי שלא עקבנו אחריו הם לא חדשות
    if (!said || said.stage === "stays" || said.stage === "unlikely") continue;
    const to = destination(list, own, arriving)?.team ?? null;
    if (arriving && !to) continue;
    const last = list.toSorted(newestFirst)[0]!;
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
    source: c.source ?? FPL_SOURCE,
    id: c.id, auto: c.auto, at: c.at,
  };
}


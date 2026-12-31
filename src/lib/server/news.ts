import "server-only";
import { cacheLife } from "next/cache";
import { XMLParser } from "fast-xml-parser";
import { DEMO, NEWS_SOURCES, type NewsSource } from "@/lib/config";
import { demoNews } from "@/lib/demo/demo";
import { ownerMap } from "@/lib/league/ownership";
import { createMatcher } from "@/lib/match/match-players";
import { fold } from "@/lib/text";
import { clubsIn, isDone, isPremier, namesIn } from "@/lib/transfers/headlines";
import { liveTransfers } from "@/lib/transfers/live-transfers";
import { findSignings } from "@/lib/transfers/signings";
import type { NewsItem, NewsState, Outsider, PlayerIdentity, Pos, RawBootstrap } from "@/lib/types";
import { getNameIndex } from "./fpl";
import { cached } from "./http";

const TRANSFER_WORDS =
  /\b(transfers?|sign(s|ed|ing|ings)?|bids?|loan|release clause|january|medical|here we go|swoop|deal|offer(s|ed)?|enquir(y|ies)|target(s|ing)?|exit|leave|sell(ing)?|join(s|ing)?|move|window|romano|price tag|fee)\b/i;

const parser = new XMLParser({ ignoreAttributes: true, trimValues: true });

export interface FeedItem { title: string; url: string; at: string | null; tags?: string[] }
type Draft = Omit<NewsItem, "players"> & Pick<FeedItem, "tags">;

interface EspnNews { articles?: { headline?: string; published?: string; links?: { web?: { href?: string } }; categories?: { type?: string; description?: string }[] }[] }
/** הכותרות של ESPN, עם שמות השחקנים שהוא תייג וגם מוזכרים בכותרת */
export function parseEspn(raw: EspnNews): FeedItem[] {
  return (raw.articles ?? []).flatMap((a) => {
    const url = a.links?.web?.href ?? "";
    if (!a.headline || !/^https:\/\//.test(url)) return [];
    const words = fold(a.headline);
    const tags = (a.categories ?? []).flatMap((c) => (c.type === "athlete" && c.description && words.includes(fold(c.description).split(" ").at(-1)!) ? [c.description] : []));
    return [{ title: a.headline, url, at: a.published ?? null, tags }];
  });
}

export function parseFeed(xml: string): FeedItem[] {
  const channel = parser.parse(xml)?.rss?.channel;
  const items: unknown[] = Array.isArray(channel?.item) ? channel.item : channel?.item ? [channel.item] : [];
  return items.flatMap((x) => {
    const it = x as Record<string, unknown>;
    const title = decode(String(it.title ?? "")).trim();
    const url = String(it.link ?? "").trim();
    if (!title || !/^https?:\/\//.test(url)) return [];
    // Sky כותבים BST, ש-Date לא מכיר
    const ms = Date.parse(String(it.pubDate ?? "").replace(/\bBST\b/, "+0100"));
    return [{ title, url, at: Number.isNaN(ms) ? null : new Date(ms).toISOString() }];
  });
}

const decode = (s: string) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** כל מקור נשמר לבד. מקור שנכשל זורק שגיאה, ולכן לא נשמר ומנסים אותו שוב בפנייה הבאה. */
async function load(src: NewsSource): Promise<Draft[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  const res = await fetch(src.url, {
    cache: "no-store",
    headers: { accept: "application/rss+xml, application/xml, text/xml", "user-agent": "draftfantasy (personal league dashboard)" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`${src.name} ${res.status}`);
  return (src.espn ? parseEspn(await res.json()) : parseFeed(await res.text()))
    .filter((i) => src.transfersOnly || TRANSFER_WORDS.test(i.title))
    .map((i) => ({ tags: i.tags, id: i.url, title: i.title, url: i.url, at: i.at, source: src.name, sourceId: src.id }));
}

const ESPN = "https://site.api.espn.com/apis";
const TYPE: Record<string, Pos> = { G: 1, D: 2, M: 3, F: 4 };
const HOUR = 3600_000;
/** מוצא ב-ESPN שחקן לפי שם מלא. מאמנים, עיתונאים ומי שפרש חוזרים כ-null. */
export const lookup = (name: string) => cached<Outsider | null>(`espn:${fold(name)}`, 24 * HOUR, async () => {
  const get = async (url: string) => {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(`ESPN ${res.status}`);
    return res.json();
  };
  const found = await get(`${ESPN}/search/v2?limit=5&type=player&query=${encodeURIComponent(name)}`) as { results?: { contents?: { displayName?: string; sport?: string; uid?: string }[] }[] };
  const hit = found.results?.flatMap((r) => r.contents ?? []).find((c) => c.sport === "soccer" && fold(c.displayName ?? "") === fold(name));
  const espn = Number(hit?.uid?.split("a:")[1]);
  if (!espn) return null;
  const { athlete: a } = await get(`${ESPN}/common/v3/sports/soccer/athletes/${espn}`) as { athlete?: { displayName?: string; active?: boolean; gender?: string; position?: { abbreviation?: string }; team?: { displayName?: string } } };
  const type = TYPE[a?.position?.abbreviation ?? ""];
  const team = a?.team?.displayName;
  if (!a?.active || a.gender === "FEMALE" || !type || !team) return null;
  return { espn, name: a.displayName ?? name, team: clubsIn(team)[0]?.team ?? team, type };
});

/** כמה שמות לבדוק בכל טעינה. מה שכבר נבדק שמור ליום. */
const MAX_LOOKUPS = 30;
/** מי בכותרות עוד לא ב-FPL. רק כשקבוצה מהליגה מוזכרת, או כש-ESPN תייג אותו. */
async function findOutsiders(items: (NewsItem & Pick<FeedItem, "tags">)[]): Promise<Map<string, Outsider>> {
  const byItem = items.filter((i) => !i.players.length).map((i) => ({ id: i.id, names: i.tags?.length ? i.tags : clubsIn(i.title).some((c) => isPremier(c.team)) ? namesIn(i.title) : [] }));
  const titles = new Map(items.map((i) => [i.id, i.title]));
  // מי שאולי כבר חתם נבדק ראשון
  const names = [...new Set(byItem.sort((a, b) => Number(isDone(titles.get(b.id)!)) - Number(isDone(titles.get(a.id)!))).flatMap((i) => i.names))].slice(0, MAX_LOOKUPS);
  const found = new Map<string, Outsider>();
  await Promise.all(names.map(async (n) => { const o = await lookup(n).catch(() => null); if (o) found.set(n, o); }));
  return new Map(byItem.flatMap((i) => { const o = i.names.map((n) => found.get(n)).filter((x) => x !== undefined); return o.length === 1 ? [[i.id, o[0]!] as const] : []; }));
}

export async function getNews(): Promise<NewsState> {
  const failed: string[] = [];
  let items: Draft[] = [];
  let base: Pick<RawBootstrap, "elements" | "teams"> = { elements: [], teams: [] };
  if (DEMO) {
    items = demoNews();
  } else {
    const results = await Promise.allSettled(NEWS_SOURCES.map((s) => load(s)));
    results.forEach((r, i) => {
      if (r.status === "fulfilled") items.push(...r.value);
      else failed.push(NEWS_SOURCES[i]!.name);
    });
  }

  let match: (t: string) => number[] = () => [];
  // בחדשות מופיעים גם שחקנים פנויים שעדיין לא נטענו לחיפוש.
  const players = new Map<number, PlayerIdentity>();
  let owners = new Map<number, number | null>();
  try {
    const { bootstrap, ownership } = await getNameIndex();
    base = bootstrap;
    match = createMatcher(bootstrap.elements);
    const teams = new Map(bootstrap.teams.map((t) => [t.id, t.short_name]));
    for (const e of bootstrap.elements) {
      players.set(e.id, { id: e.id, code: e.code, name: e.web_name, team: teams.get(e.team) ?? "?", type: e.element_type as Pos });
    }
    owners = ownerMap(ownership);
  } catch {
    // בלי רשימת השחקנים החדשות עדיין שוות, רק בלי שיוך לבעלים
  }

  const seen = new Set<string>();
  const list = items
    .filter((i) => !seen.has(i.url) && seen.add(i.url))
    .sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))
    // מספיק לשלושה ימים, כי לפיהם נספר מי חם במעקב. כותרת על חתימה לא נופלת גם ביום עמוס.
    .filter((x, i) => i < 150 || isDone(x.title))
    .map((i) => ({ ...i, players: match(i.title).map((id) => ({ ...players.get(id)!, ownerId: owners.get(id) ?? null })) }));
  const outsiders = DEMO ? new Map<string, Outsider>() : await findOutsiders(list);
  const done = list.map(({ tags: _, ...i }): NewsItem => { const o = outsiders.get(i.id); return o ? { ...i, names: [o] } : i; });
  const transfers = liveTransfers(done, base, Date.now());
  return { failed, updatedAt: new Date().toISOString(), items: done, transfers, signings: findSignings(done, base, transfers) };
}

/** השוק לא מחכה לאתרי החדשות: אם הם איטיים, משתמשים ברשימה שנחקרה */
const PATIENCE = 3000;
export const quickTransfers = () => Promise.race([
  getNews().then((n) => n.transfers, () => undefined),
  new Promise<undefined>((done) => setTimeout(done, PATIENCE)),
]);

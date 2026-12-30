import "server-only";
import { cacheLife } from "next/cache";
import { XMLParser } from "fast-xml-parser";
import { DEMO, NEWS_SOURCES, type NewsSource } from "./config";
import { demoNews } from "./demo";
import { getNameIndex } from "./fpl";
import { createMatcher } from "./match-players";
import { ownerMap } from "./ownership";
import type { NewsItem, NewsState, PlayerIdentity, Pos } from "./types";

const TRANSFER_WORDS =
  /\b(transfers?|sign(s|ed|ing|ings)?|bids?|loan|release clause|january|medical|here we go|swoop|deal|offer(s|ed)?|enquir(y|ies)|target(s|ing)?|exit|leave|sell(ing)?|join(s|ing)?|move|window|romano|price tag|fee)\b/i;

const parser = new XMLParser({ ignoreAttributes: true, trimValues: true });

export interface FeedItem { title: string; url: string; at: string | null }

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
async function load(src: NewsSource): Promise<Omit<NewsItem, "players">[]> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  const res = await fetch(src.url, {
    cache: "no-store",
    headers: { accept: "application/rss+xml, application/xml, text/xml", "user-agent": "draftfantasy (personal league dashboard)" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`${src.name} ${res.status}`);
  return parseFeed(await res.text())
    .filter((i) => src.transfersOnly || TRANSFER_WORDS.test(i.title))
    .map((i) => ({ id: i.url, title: i.title, url: i.url, at: i.at, source: src.name, sourceId: src.id }));
}

export async function getNews(): Promise<NewsState> {
  const failed: string[] = [];
  let items: Omit<NewsItem, "players">[] = [];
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
  return {
    failed,
    updatedAt: new Date().toISOString(),
    items: items
      .filter((i) => !seen.has(i.url) && seen.add(i.url))
      .sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""))
      // מספיק לשלושה ימים, כי לפיהם נספר מי חם במעקב
      .slice(0, 150)
      .map((i) => ({
        ...i,
        players: match(i.title).map((id) => ({ ...players.get(id)!, ownerId: owners.get(id) ?? null })),
      })),
  };
}

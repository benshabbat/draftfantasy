import "server-only";
import { XMLParser } from "fast-xml-parser";
import { DEMO, NEWS_SOURCES, type NewsSource } from "./config";
import { demoNews } from "./demo";
import { getNameIndex } from "./fpl";
import { createMatcher } from "./match-players";
import type { NewsItem, NewsState } from "./types";

const TTL = 5 * 60 * 1000;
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

async function load(src: NewsSource): Promise<Omit<NewsItem, "players">[]> {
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

let memo: { at: number; value: Promise<NewsState> } | null = null;

export function getNews(): Promise<NewsState> {
  if (memo && Date.now() - memo.at < TTL) return memo.value;
  const value = build();
  memo = { at: Date.now(), value };
  // אם כל המקורות נפלו, לא שומרים את הכישלון חמש דקות
  value.then((v) => { if (!v.items.length) memo = null; }, () => { memo = null; });
  return value;
}

async function build(): Promise<NewsState> {
  const failed: string[] = [];
  let items: Omit<NewsItem, "players">[] = [];
  if (DEMO) {
    items = demoNews();
  } else {
    const results = await Promise.allSettled(NEWS_SOURCES.map(load));
    results.forEach((r, i) => {
      if (r.status === "fulfilled") items.push(...r.value);
      else failed.push(NEWS_SOURCES[i]!.name);
    });
  }

  let match: (t: string) => number[] = () => [];
  const names = new Map<number, string>();
  const owners = new Map<number, number | null>();
  try {
    const { bootstrap, ownership } = await getNameIndex();
    match = createMatcher(bootstrap.elements);
    for (const e of bootstrap.elements) names.set(e.id, e.web_name);
    for (const o of ownership.element_status) owners.set(o.element, o.owner);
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
      .slice(0, 60)
      .map((i) => ({
        ...i,
        players: match(i.title).map((id) => ({ id, name: names.get(id) ?? "", ownerId: owners.get(id) ?? null })),
      })),
  };
}

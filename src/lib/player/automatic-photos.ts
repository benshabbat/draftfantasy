import type { PhotoIds } from "@/lib/types";
import { playerPhotos } from "./player-photos";

// Only numeric IDs come from this feed. Image hosts and paths stay in the app.
const FEED = "https://raw.githubusercontent.com/benshabbat/draftfantasy/player-photos/photos.json";
export const REFRESH_MS = 30 * 60_000;
type Feed = Record<number, Pick<PhotoIds, "espn" | "fotmob">>;
let cache: { until: number; data: Promise<Feed> } | undefined;

function index(): Promise<Feed> {
  if (cache && Date.now() < cache.until) return cache.data;
  const data = fetch(FEED, { signal: AbortSignal.timeout(5000), referrerPolicy: "no-referrer" })
    .then(async (res) => {
      if (!res.ok) throw new Error("Photo index unavailable");
      const feed = await res.json();
      if (!feed || typeof feed !== "object" || Array.isArray(feed)) throw new Error("Invalid photo index");
      return feed as Feed;
    })
    .catch(() => {
      if (cache?.data === data) cache.until = Date.now() + 60_000;
      return {};
    });
  cache = { until: Date.now() + REFRESH_MS, data };
  return data;
}

function id(value?: number) {
  return value && Number.isSafeInteger(value) && value > 0 && value < 1e10 ? value : undefined;
}

export async function automaticPhotos(code: number): Promise<string[]> {
  if (!id(code)) return [];
  const ids = (await index())[code];
  const known = playerPhotos(code);
  return playerPhotos({ espn: id(ids?.espn), fotmob: id(ids?.fotmob) })
    .filter((url) => !known.includes(url));
}

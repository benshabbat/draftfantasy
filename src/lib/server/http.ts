import "server-only";
import { FPL_API } from "@/lib/config";
import { SEC } from "@/lib/time";

/* מטמון קטן בזיכרון: כמה טאבים פתוחים לא יכפילו את הבקשות, ובקשות מקבילות מתאחדות לאחת. */
const cache = new Map<string, { at: number; value: Promise<unknown> }>();

export function cached<T>(path: string, ttl: number, load = () => fetchJson<T>(path)): Promise<T> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < ttl) return hit.value as Promise<T>;
  const value = load();
  cache.set(path, { at: Date.now(), value });
  value.catch(() => {
    if (cache.get(path)?.value === value) cache.delete(path);
  });
  return value;
}

/** כל בקשה לאתר אחר עוברת כאן. תשובה שגויה או איטית מדי זורקת שגיאה. */
export async function get(url: string, timeout = 10 * SEC, accept = "application/json"): Promise<Response> {
  const res = await fetch(url, {
    cache: "no-store",
    headers: { accept, "user-agent": "draftfantasy (personal league dashboard)" },
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
}

export const fetchJson = async <T>(path: string, timeout?: number): Promise<T> =>
  (await get(path.startsWith("https:") ? path : FPL_API + path, timeout)).json();

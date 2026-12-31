import "server-only";
import { FPL_API } from "@/lib/config";

export const SEC = 1000;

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

export async function fetchJson<T>(path: string, timeout = 10 * SEC): Promise<T> {
  const res = await fetch(path.startsWith("https:") ? path : FPL_API + path, {
    cache: "no-store",
    headers: { accept: "application/json", "user-agent": "draftfantasy (personal league dashboard)" },
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return (await res.json()) as T;
}

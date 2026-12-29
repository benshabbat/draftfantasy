/**
 * מחזיר את next, אבל שומר את ההפניות של prev בכל מקום שהתוכן זהה.
 * כך selector של Zustand על שחקן אחד לא מרנדר כשרק שחקן אחר השתנה.
 */
export function share<T>(prev: T, next: T): T {
  if (Object.is(prev, next)) return prev;
  if (typeof prev !== "object" || typeof next !== "object" || prev === null || next === null) return next;
  if (Array.isArray(prev) !== Array.isArray(next)) return next;

  const a = prev as Record<string, unknown>;
  const b = next as Record<string, unknown>;
  const keys = Object.keys(b);
  let same = keys.length === Object.keys(a).length;
  const out: Record<string, unknown> = Array.isArray(next) ? ([] as unknown as Record<string, unknown>) : {};
  for (const k of keys) {
    out[k] = k in a ? share(a[k], b[k]) : b[k];
    if (!(k in a) || out[k] !== a[k]) same = false;
  }
  return same ? prev : (out as T);
}

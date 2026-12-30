/** אותיות לטיניות בלי סימנים: Ødegaard הופך ל-odegaard */
export const fold = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ø/gi, "o").replace(/ı/g, "i").replace(/ß/g, "ss").replace(/ł/gi, "l").replace(/æ/gi, "ae").replace(/đ/gi, "d").toLowerCase();

/*
 * חיפוש שמות בעברית: גם "מרמוש" וגם "Marmoush" הופכים לשלד עיצורים אחד (mrms), ומשווים ביניהם.
 * לא מושלם, אבל תופס את רוב השמות בלי מילון.
 */
const squeeze = (s: string) => s.replace(/(.)\1+/g, "$1");

export function latinSkeleton(name: string): string {
  return squeeze(
    fold(name)
      .replace(/[^a-z ]/g, " ")
      .replace(/tsch|tch|ch/g, "C").replace(/sh|sch/g, "s").replace(/ph/g, "p").replace(/th/g, "t").replace(/ck/g, "k")
      .replace(/tz/g, "ts").replace(/x/g, "ks")
      .replace(/c(?=[eiy])/g, "s").replace(/[cq]/g, "k")
      .replace(/v/g, "b").replace(/f/g, "p").replace(/z/g, "s")
      .replace(/[aeiouyhw ]/g, ""),
  );
}

const HEB: Record<string, string> = {
  ב: "b", ג: "g", ד: "d", ז: "s", ח: "k", ט: "t", כ: "k", ך: "k", ל: "l", מ: "m", ם: "m", נ: "n", ן: "n", ס: "s",
  פ: "p", ף: "p", צ: "ts", ץ: "ts", ק: "k", ר: "r", ש: "s", ת: "t",
};

/** כמה אפשרויות, כי ו' בתחילת מילה יכולה להיות v או w */
export function hebrewSkeletons(text: string): string[] {
  const base = text.replace(/צ['׳]/g, "C").replace(/ץ['׳]/g, "C").replace(/ג['׳]/g, "j").replace(/ז['׳]/g, "j");
  const run = (s: string) => squeeze([...s].map((c) => (c === "C" || c === "j" || c === "b" ? c : HEB[c] ?? "")).join(""));
  return [...new Set([run(base), run(base.replace(/(^|\s)ו+/g, "$1b"))])].filter(Boolean);
}

export const hasHebrew = (s: string) => /[\u0590-\u05FF]/.test(s);

export interface Searchable { name: string; fullName: string }

/** 0 התאמה מלאה, 1 תחילת שם, 2 באמצע, null אין התאמה */
export function matchRank(p: Searchable, query: string): 0 | 1 | 2 | null {
  const q = query.trim();
  if (!q) return null;
  const words = [p.name, ...p.fullName.split(" ")];
  if (!hasHebrew(q)) {
    const f = fold(q);
    const names = [...words, p.fullName].map(fold);
    if (names.includes(f)) return 0;
    if (names.some((n) => n.startsWith(f) || n.split(/[ .'-]/).some((w) => w.startsWith(f)))) return 1;
    return f.length >= 3 && names.some((n) => n.includes(f)) ? 2 : null;
  }
  const keys = [...words, p.fullName, ...p.name.split(/[ .-]/)].map(latinSkeleton).filter(Boolean);
  let best: 0 | 1 | 2 | null = null;
  for (const s of hebrewSkeletons(q)) {
    if (keys.includes(s)) return 0;
    if (s.length >= 2 && keys.some((k) => k.startsWith(s))) best = 1;
    else if (s.length >= 3 && best === null && keys.some((k) => k.includes(s))) best = 2;
  }
  return best;
}

export function searchPlayers<T extends Searchable & { total: number }>(list: T[], query: string, limit = 12): T[] {
  return list
    .flatMap((p) => { const r = matchRank(p, query); return r === null ? [] : [{ p, r }]; })
    .sort((a, b) => a.r - b.r || b.p.total - a.p.total)
    .slice(0, limit)
    .map((x) => x.p);
}

import { fold } from "@/lib/text";
import { namesIn } from "@/lib/transfers/headlines";
import type { RawElement } from "@/lib/types";

/** שמות משפחה שהם גם מילים או שמות פרטיים נפוצים: מזהים אותם רק עם השם המלא. */
const AMBIGUOUS = new Set([
  "white", "hall", "rice", "wood", "burn", "cook", "bard", "gray", "moore", "king", "young", "brooks", "reed", "scott",
  "thomas", "james", "wilson", "henry", "johnson", "henderson", "martinez", "silva", "fernandes", "fernandez", "smith",
  "adams", "robinson", "lewis", "jones", "neto", "barry", "anthony", "david", "allan", "gomez", "gomes", "sanchez",
  "hughes", "davis", "davies", "collins", "keane", "mitchell", "richards", "santos", "simms", "abraham", "hill", "murphy",
  "larsson", "larsen", "diop", "diouf", "fofana", "miley", "gabriel", "rayan", "enzo", "kevin", "carvalho", "timber",
]);

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/**
 * שם שלם בתוך טקסט, לא חלק ממילה אחרת. הבדיקה המדויקת נבנית רק כשהשם בכלל מופיע:
 * אחרת אלפי שמות נבדקים מול כל כותרת, וזה תוקע את השרת לכמה שניות.
 */
function whole(name: string) {
  let exact: RegExp | undefined;
  const re = () => (exact ??= new RegExp(`(?<![\\p{L}\\p{N}])${esc(name)}(?![\\p{L}\\p{N}])`, "u"));
  return { in: (text: string) => text.includes(name) && re().test(text), cut: (text: string) => text.replace(re(), " | ") };
}

export interface NameMatcher {
  (title: string): number[];
}

/** בונה פונקציה שמוצאת בכותרת באנגלית שחקנים מהמשחק. */
export function createMatcher(elements: Pick<RawElement, "id" | "web_name" | "first_name" | "second_name">[]): NameMatcher {
  const full: { id: number; name: ReturnType<typeof whole>; len: number }[] = [];
  const surnameCount = new Map<string, number>();
  const surname = new Map<number, string>();

  for (const e of elements) {
    const first = fold(e.first_name).split(" ")[0] ?? "";
    const parts = fold(e.second_name).split(" ").filter(Boolean);
    const last = parts.at(-1) ?? "";
    const web = fold(e.web_name).replace(/^[a-z]\./, "").trim();
    const names = new Set([`${fold(e.first_name)} ${fold(e.second_name)}`, `${first} ${parts[0] ?? ""}`, `${first} ${last}`, `${first} ${web}`]);
    for (const n of names) if (n.trim().includes(" ")) full.push({ id: e.id, name: whole(n.trim()), len: n.length });
    surname.set(e.id, web);
    surnameCount.set(web, (surnameCount.get(web) ?? 0) + 1);
  }
  full.sort((a, b) => b.len - a.len);

  const single = [...surname]
    .filter(([, n]) => n.length >= 4 && surnameCount.get(n) === 1 && !AMBIGUOUS.has(n))
    .map(([id, n]) => ({ id, name: whole(n) }));

  const firsts = new Map(elements.map((e) => [e.id, fold(`${e.first_name} ${e.second_name}`).split(/[ -]/)]));

  return (title) => {
    let text = fold(title);
    const found = new Set<number>();
    // קודם שמות מלאים, ומוחקים אותם מהטקסט: כך "Rayan Cherki" לא נתפס גם כ-Rayan.
    for (const f of full) {
      if (f.name.in(text)) {
        found.add(f.id);
        text = f.name.cut(text);
      }
    }
    // "Yan Diomande" הוא לא Diomande של Forest: שם פרטי אחר לפני שם המשפחה הוא שחקן אחר
    const people = namesIn(title).map(fold);
    for (const s of single) {
      if (!s.name.in(text)) continue;
      const other = people.some((n) => s.name.in(n) && !firsts.get(s.id)!.includes(n.split(/[ -]/)[0]!));
      if (!other) found.add(s.id);
    }
    return [...found];
  };
}

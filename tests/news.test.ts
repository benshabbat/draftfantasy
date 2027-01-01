import { describe, expect, it, vi } from "vitest";
import { createMatcher } from "@/lib/match/match-players";
vi.mock("server-only", () => ({}));

const el = (id: number, first_name: string, second_name: string, web_name = second_name) => ({ id, first_name, second_name, web_name });
const match = createMatcher([
  el(1, "Rayan", "Cherki"), el(2, "Rayan", "Vitor", "Rayan"), el(3, "Lewis", "Hall"), el(4, "Martin", "Ødegaard"),
  el(5, "James", "Maddison"), el(6, "Omar", "Marmoush"), el(7, "Harry", "Wilson"), el(8, "Callum", "Wilson"),
]);

describe("זיהוי שחקנים בכותרות", () => {
  it("שם משפחה ייחודי", () => expect(match("Papers: Cherki considering his future")).toEqual([1]));
  it("שם מלא לא מתבלבל עם שחקן אחר", () => expect(match("Rayan Cherki wants out")).toEqual([1]));
  it("שם נפוץ רק עם השם המלא", () => {
    expect(match("City Hall meeting")).toEqual([]);
    expect(match("Lewis Hall to Man Utd?")).toEqual([3]);
  });
  it("סימנים מיוחדים", () => expect(match("Odegaard signs new deal")).toEqual([4]));
  it("שמות כפולים", () => {
    expect(match("Wilson injury")).toEqual([]);
    expect(match("Harry Wilson joins Leeds")).toEqual([7]);
  });
  it("לא תופס חלק ממילה", () => expect(match("Maddisonesque goal")).toEqual([]));
  it("הבדיקה היקרה רצה רק על שמות שמופיעים בכותרת, לא על כל השחקנים", () => {
    const find = createMatcher(Array.from({ length: 700 }, (_, id) => el(id, `First${id}`, `Player${id}x`)));
    const exact = vi.spyOn(RegExp.prototype, "test");
    expect(find("City Hall meeting")).toEqual([]);
    expect(find("First7 Player7x set to join Arsenal")).toEqual([7]);
    expect(exact.mock.calls.length).toBeLessThan(20);
    exact.mockRestore();
  });
});

describe("קריאת RSS", () => {
  it("כותרת, קישור, תאריך כולל BST, ומסנן קישורים לא תקינים", async () => {
    const { parseFeed } = await import("@/lib/server/news");
    const items = parseFeed(`<rss version="2.0"><channel><title>x</title>
      <item><title><![CDATA[Bid &amp; deal]]></title><link>https://a.com/1</link><pubDate>Fri, 31 Jul 2026 13:05:00 BST</pubDate></item>
      <item><title>Spurs&#8217; plan</title><link>https://a.com/2</link></item>
      <item><title>bad</title><link>javascript:alert(1)</link></item></channel></rss>`);
    expect(items).toEqual([
      { title: "Bid & deal", url: "https://a.com/1", at: "2026-07-31T12:05:00.000Z" },
      { title: "Spurs’ plan", url: "https://a.com/2", at: null },
    ]);
  });
});

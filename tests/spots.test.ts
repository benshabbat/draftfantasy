import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { demoBundle } from "@/lib/demo/demo";
import { spotDetail, spotName, spotOf, summarizeSpots, type Start } from "@/lib/player/spots";
import { PAST_STARTS } from "@/lib/player/spots-data";
vi.mock("server-only", () => ({}));

describe("תפקיד מדויק", () => {
  it("אותו סימון אומר תפקיד אחר בכל מערך", () => {
    expect(["4-2-3-1", "4-3-3", "3-4-2-1", "4-4-2"].map((f) => spotOf("LM", f))).toEqual(["dm", "cm", "wb", "lw"]);
    expect(["3-4-2-1", "4-4-2"].map((f) => spotOf("CF-L", f))).toEqual(["am", "st"]);
    expect(["4-2-3-1", "5-3-2"].map((f) => spotOf("RB", f))).toEqual(["rb", "wb"]);
    expect([spotOf("CD-L", "4-3-3"), spotOf("AM-R", "4-2-3-1"), spotOf("D", "4-2-3-1"), spotOf("G", "4-3-3")]).toEqual(["cb", "rw", null, null]);
  });
  it("הנפוץ ב-8 הפתיחות האחרונות, ובשוויון האחרון", () => {
    const old: Start[] = [1, 2, 3, 4, 5].map((gw) => [gw, "st"]);
    const now: Start[] = [6, 7, 8, 9, 10, 11].map((gw) => [gw, "am"]);
    expect(summarizeSpots([...now, ...old])).toEqual({ main: "am", times: 6, starts: 8, also: ["st"] });
    expect(summarizeSpots([[1, "cm"], [2, "dm"]])).toMatchObject({ main: "dm", also: [] });
    expect(summarizeSpots([])).toBeNull();
  });
  it("השם שומר על העמדה ב-FPL, ובלי תפקיד ידוע אין שם", () => {
    expect([spotName(3, "dm"), spotName(3, "dm", true), spotName(2, "lw"), spotName(3, "st")]).toEqual(["קשר אחורי", "אחורי", "מגן בעמדת כנף", "קשר בעמדת חלוץ"]);
    expect([spotName(1, undefined), spotName(4, "st"), spotName(3, undefined)]).toEqual([undefined, undefined, undefined]);
    expect(spotDetail({ main: "rw", times: 5, starts: 8, also: ["am"] })).toBe("כנף ימין, ב-5 מ-8 הפתיחות האחרונות. גם קשר התקפי");
  });
  it("שחקנים מוכרים בקובץ: Wirtz, Hall, Rúben Dias ו-Calvert-Lewin", () => {
    expect([366, 449, 390, 346].map((id) => summarizeSpots(PAST_STARTS[id]!)!.main)).toEqual(["am", "lb", "cb", "st"]);
  });
});

describe("תפקידים ממחזורים חדשים", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());
  it("נטענים רק המחזורים שאחרי הקובץ, ותקלה לא מוחקת את מה ששמור", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const urls: string[] = [];
    vi.stubGlobal("fetch", async (u: string) => {
      urls.push(u.split("/api")[1]!);
      if (u.endsWith("/game")) return Response.json({ current_event: 20, next_event: 21 });
      if (u.endsWith("/bootstrap-static")) return Response.json(demoBundle(0).bootstrap);
      return new Response("", { status: 500 });
    });
    const { getSpots } = await import("@/lib/server/fpl");
    expect((await getSpots())[366]?.main).toBe("am");
    expect([...new Set(urls.filter((u) => u.includes("/event/")))].sort()).toEqual(["/event/19/live", "/event/20/live"]);
  });
});

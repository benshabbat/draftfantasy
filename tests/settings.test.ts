import { describe, expect, it, vi } from "vitest";
import { settingsStore } from "@/stores/settings-store";

// בלי זיכרון של דפדפן החנות לא שומרת כלום, אז נותנים לה אחד
const saved = vi.hoisted(() => {
  const map = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => map.set(k, v), removeItem: (k: string) => map.delete(k) });
  return () => JSON.parse(map.get("draftfantasy")!).state as Record<string, unknown>;
});

describe("מה שנשמר בדפדפן", () => {
  it("רק ההעדפות, בלי פעולות ובלי מצב רגעי", () => {
    settingsStore.getState().toggleWatch(7);
    expect(Object.keys(saved()).sort()).toEqual(
      ["filter", "keep", "movesAt", "movesBefore", "movesSeen", "newSince", "notify", "seenAt", "signingsSeen", "signingsTold", "theme", "watch"],
    );
    expect(saved().watch).toEqual([7]);
  });
  it("מה שנשמר חוזר, ומה שעוד לא היה קיים מקבל ברירת מחדל", async () => {
    settingsStore.setState({ watch: [] });
    localStorage.setItem("draftfantasy", JSON.stringify({ state: { watch: [9], theme: "night" }, version: 1 }));
    await settingsStore.persist.rehydrate();
    expect(settingsStore.getState()).toMatchObject({ watch: [9], theme: "night", keep: [78], signingsTold: [], loaded: true });
  });
  it("חתימה נרשמת פעם אחת, וההתראות נספרות לחוד", () => {
    settingsStore.setState({ signingsSeen: ["a"], signingsTold: [] });
    settingsStore.getState().markSignings(["a", "b"]);
    settingsStore.getState().markTold(["c"]);
    expect(settingsStore.getState()).toMatchObject({ signingsSeen: ["a", "b"], signingsTold: ["c"] });
    settingsStore.getState().markSignings(Array.from({ length: 500 }, (_, i) => `k${i}`));
    expect(settingsStore.getState().signingsSeen).toHaveLength(400);
  });
  it("ביקור חוזר אחרי כמה דקות לא מוחק את הסימון של מה שחדש", () => {
    vi.useFakeTimers({ now: Date.parse("2027-01-01T10:00:00Z") });
    settingsStore.setState({ seenAt: null, newSince: null });
    const visit = (minutes: number) => { vi.advanceTimersByTime(minutes * 60_000); settingsStore.getState().markSeen(); return settingsStore.getState().newSince; };
    expect([visit(0), visit(60), visit(5), visit(60)]).toEqual([null, "2027-01-01T10:00:00.000Z", "2027-01-01T10:00:00.000Z", "2027-01-01T11:05:00.000Z"]);
    vi.useRealTimers();
  });
});

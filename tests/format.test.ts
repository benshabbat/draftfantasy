import { describe, expect, it } from "vitest";
import { fmtIn } from "@/lib/format";

describe("כמה זמן נשאר עד מועד", () => {
  const now = Date.parse("2026-12-31T12:00:00Z");
  it.each([
    ["2026-12-31T12:00:30Z", "עוד דקה"],
    ["2026-12-31T12:40:00Z", "עוד 40 דקות"],
    ["2026-12-31T13:59:00Z", "עוד שעה"],
    ["2026-12-31T14:10:00Z", "עוד שעתיים"],
    ["2027-01-01T18:30:00Z", "עוד 30 שעות"],
    ["2027-01-02T12:00:00Z", "עוד יומיים"],
    ["2027-01-05T13:00:00Z", "עוד 5 ימים"],
  ])("%s", (iso, text) => expect(fmtIn(iso, now)).toBe(text));
  it("מועד שעבר או שבור לא מוצג", () => {
    expect(fmtIn("2026-12-31T11:59:00Z", now)).toBeNull();
    expect(fmtIn("", now)).toBeNull();
  });
});

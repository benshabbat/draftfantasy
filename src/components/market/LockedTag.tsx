"use client";

import { fmtWhen } from "@/lib/format";
import { useLive } from "@/stores/league-provider";

/** פנוי, אבל נעול: אפשר רק לבקש אותו ב-waiver הבא */
export function LockedTag() {
  const waiver = useLive((d) => d.waiver);
  return <i data-con>נעול עד ה-waiver {waiver ? `ב${fmtWhen(waiver.at)}` : "הבא"}</i>;
}

"use client";

import Link from "next/link";
import { fmtIn, fmtWhen } from "@/lib/format";
import { roundOver } from "@/lib/league/fixtures";
import { useLive } from "@/stores/league-provider";
import { ManagerName } from "@/components/shared/Owner";

/** כשהמחזור נגמר: מול מי המחזור הבא, מה המועד הקרוב ומה לעשות עד אליו */
export function NextStep() {
  const next = useLive((d) => d.next);
  const now = useLive((d) => Date.parse(d.updatedAt));
  const over = useLive(roundOver);
  if (!next || !over) return null;
  const waivers = next.waivers && fmtIn(next.waivers, now);
  const deadline = next.deadline && fmtIn(next.deadline, now);
  const step = waivers ? { what: "בקשות waiver", at: next.waivers!, left: waivers, href: { pathname: "/market" }, todo: "את מי להביא" }
    : deadline ? { what: "נעילת ההרכב", at: next.deadline!, left: deadline, href: { pathname: "/market", hash: "lineup" }, todo: "ההרכב הבא" } : null;
  if (!step) return null;
  return (
    <section className="next-step" aria-label={`מחזור ${next.gw}`}>
      <div>
        <h2>מחזור {next.gw}{next.opponentEntryId !== null && <> מול <Link href={{ pathname: "/rivals", hash: "about" }}><ManagerName entryId={next.opponentEntryId} /></Link></>}</h2>
        <p>{step.what}: <b>{step.left}</b> <small>{fmtWhen(step.at)}</small></p>
      </div>
      <Link className="solid" href={step.href}>{step.todo}</Link>
    </section>
  );
}

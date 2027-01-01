"use client";

import Link from "next/link";
import { fmtWhen } from "@/lib/format";
import { roundOver } from "@/lib/league/fixtures";
import { UNTIL } from "@/lib/league/round";
import { useLive, useNextStop } from "@/stores/league-provider";
import { ManagerName } from "@/components/shared/Owner";

/** המחזור נגמר ו-FPL עוד לא סגר אותו: התוצאה עדיין במרכז, ומעליה מה המועד הקרוב */
export function NextStep() {
  const next = useLive((d) => d.next);
  const over = useLive(roundOver);
  const stop = useNextStop();
  if (!next || !over || !stop) return null;
  return (
    <section className="next-step" aria-label={`מחזור ${next.gw}`}>
      <div>
        <h2>מחזור {next.gw}{next.opponentEntryId !== null && <> מול <Link href={{ pathname: "/rivals", hash: "about" }}><ManagerName entryId={next.opponentEntryId} /></Link></>}</h2>
        <p><b>{stop.left[0].text}</b> {UNTIL[stop.kind]} <small>{fmtWhen(stop.at)}</small></p>
      </div>
      <Link className="solid" href="/market">את מי להביא</Link>
    </section>
  );
}

"use client";

import Link from "next/link";
import { fmtWhen } from "@/lib/format";
import type { SideTone } from "@/lib/league/duel";
import { bestLineup } from "@/lib/league/lineup";
import { UNTIL } from "@/lib/league/round";
import type { Duel, LiveState } from "@/lib/types";
import { useLeague, useLive, useMyEntryId, useNextStop } from "@/stores/league-provider";
import { Scoreboard, SmallScore, TeamHead } from "@/components/duel/Score";
import { Stands } from "@/components/duel/Stands";
import { LineupPitch } from "@/components/market/NextLineup";
import { MarketPending } from "@/components/shared/MarketPending";

type Next = NonNullable<LiveState["next"]>;
const LINEUP = { pathname: "/market", hash: "lineup" }, RIVAL = { pathname: "/rivals", hash: "about" };

/** בין מחזורים: מול מי המחזור הבא, כמה זמן נשאר, ומה ההרכב שכדאי לשים עד הנעילה */
export function NextDuel({ next }: { next: Next }) {
  const me = useMyEntryId();
  const managers = useLive((d) => d.managers);
  const stop = useNextStop();
  const open = stop !== null && stop.kind !== "kickoff";
  const head = (entryId: number | null, tone: SideTone) => entryId !== null && <TeamHead side={{ entryId, team: managers[entryId]?.team ?? "" }} tone={tone} />;
  return (
    <section className="arena" aria-label={`מחזור ${next.gw}`}>
      <div className="stands">
        <Stands mine={0} rival={0} />
        <Scoreboard tracked mine={head(me, "mine")} rival={head(next.opponentEntryId, "rival")}
          below={<p className="todo">{open && <Link className="solid" href="/market">את מי להביא</Link>}{next.opponentEntryId !== null && <Link className="ghost" href={RIVAL}>הכר את היריב</Link>}</p>}>
          <div className="clock">
            <small>מחזור {next.gw}</small>
            {stop && <p data-soon={stop.left.length === 1 || undefined}>{stop.left.map((x) => x && <span key={x.unit}><b>{x.n}</b>{x.unit}</span>)}</p>}
            <strong>{stop ? UNTIL[stop.kind] : "המחזור מתחיל"}</strong>
          </div>
        </Scoreboard>
      </div>
      <Signs next={next} stop={stop} />
      {open ? <Suggested gw={next.gw} /> : <p className="empty arena-empty">ההרכבים ננעלו. הם יופיעו כאן כש-FPL יפתח את המחזור.</p>}
    </section>
  );
}

/** שלטי ה-LED: מה אפשר לעשות עכשיו, ומתי המועד */
function Signs({ next, stop }: { next: Next; stop: ReturnType<typeof useNextStop> }) {
  const lock = next.deadline && <>נעילה: {fmtWhen(next.deadline)}</>;
  const [now, then] = stop?.kind === "waiver" ? [<>waiver: {fmtWhen(stop.at)}</>, lock]
    : stop?.kind === "lock" ? ["שחקן פנוי אפשר לקחת מיד", lock]
    : ["ההרכבים ננעלו", stop && <>משחק ראשון: {fmtWhen(stop.at)}</>];
  return <div className="boards"><span>{now}</span>{then && <span>{then}</span>}</div>;
}

function Suggested({ gw }: { gw: number }) {
  const me = useMyEntryId();
  const market = useLeague((s) => s.market);
  const best = market && bestLineup(market.squads[me] ?? []);
  return (
    <>
      <header><div><h2>ההרכב המומלץ</h2><small>לפי החדשות והסטטיסטיקה</small></div><Link href={LINEUP}>הסיבות ומה להחליף</Link></header>
      {best ? <LineupPitch lineup={best} gw={gw} side="mine" />
        : <div className="arena-empty waiting">{market ? <p>הסגל לא מאפשר עכשיו הרכב חוקי.</p> : <MarketPending loading="מחשב הרכב" failed="ההרכב לא חושב." />}</div>}
    </>
  );
}

/** המחזור שנסגר, בשורה אחת. הכפתור פותח את העימות המלא, עם המגרש והספסל. */
export function LastRound({ duel }: { duel: Duel }) {
  const gw = useLive((d) => d.gw);
  const select = useLeague((s) => s.selectDuel);
  return (
    <section className="next-step last-round" aria-label={`מחזור ${gw}`}>
      <div><h2>מחזור {gw} הסתיים</h2><p className="small-score"><SmallScore duel={duel} /></p></div>
      <Link className="ghost" href="/rivals" onClick={() => select(duel.id)}>לעימות המלא</Link>
    </section>
  );
}

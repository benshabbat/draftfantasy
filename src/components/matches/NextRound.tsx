"use client";

import { useEffect } from "react";
import { dayKey, fmtDay, fmtTime } from "@/lib/format";
import { loanedFrom } from "@/lib/transfers/transfers";
import type { Round } from "@/lib/types";
import { useLeague, useLive } from "@/stores/league-provider";
import { ManagerName } from "@/components/shared/Owner";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerIcon } from "@/components/shared/PlayerIcon";
import { Fact, When } from "@/components/shared/text";
import { Pending } from "@/components/shared/ui";
import { LeagueName, LeaguePlayers, MatchHead } from "./MatchParts";

/** מעבר בין כל מחזורי העונה. בהדגמה אין מחזורים קודמים. */
export function RoundPicker({ value, onChange }: { value: number; onChange: (gw: number) => void }) {
  const current = useLive((d) => d.gw);
  const first = useLive((d) => (d.demo ? d.gw : 1));
  const last = useLive((d) => d.lastGw);
  if (last <= first) return null;
  return (
    <nav className="round-picker" aria-label="מעבר בין מחזורים">
      <button onClick={() => onChange(value - 1)} disabled={value <= first}>הקודם</button>
      <select aria-label="מחזור" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {Array.from({ length: last - first + 1 }, (_, i) => first + i).map((n) => <option key={n} value={n}>מחזור {n}{n === current ? " (נוכחי)" : ""}</option>)}
      </select>
      <button onClick={() => onChange(value + 1)} disabled={value >= last}>הבא</button>
    </nav>
  );
}

/** המשחקים של מחזור שעוד לא התחיל, עם השחקנים שלי ושל היריב שלי באותו מחזור */
export function NextRound({ gw }: { gw: number }) {
  const round = useLeague((s) => s.rounds[gw]);
  const load = useLeague((s) => s.loadRound);
  useEffect(() => { void load(gw); }, [load, gw]);
  if (!round) return <Pending error={round === null} loading="טוען את המשחקים" failed="המשחקים לא נטענו." retry={() => void load(gw)} />;
  const days = [...Map.groupBy(round.fixtures, (f) => (f.kickoff ? dayKey(f.kickoff) : ""))];
  return (
    <>
      <dl className="round-facts">
        {round.opponentEntryId !== null && <Fact label="העימות שלי נגד"><ManagerName entryId={round.opponentEntryId} /></Fact>}
        <When label="סבב ה-waiver" at={round.waivers} />
        <When label="נעילת ההרכב" at={round.deadline} />
      </dl>
      <p className="xi-hint">השחקנים לפי הסגלים של עכשיו. מועדי המשחקים עוד יכולים להשתנות.</p>
      {!days.length && <p className="empty">עוד אין משחקים קבועים למחזור הזה.</p>}
      {days.map(([k, list]) => (
        <section key={k} className="day">
          <h2>{k ? fmtDay(list[0]!.kickoff!) : "עוד לא נקבע מועד"}</h2>
          <div className="matches">{list.map((f) => <NextMatch key={f.id} f={f} rivalId={round.opponentEntryId} />)}</div>
        </section>
      ))}
    </>
  );
}

function NextMatch({ f, rivalId }: { f: Round["fixtures"][number]; rivalId: number | null }) {
  const players = useLive((d) => d.players);
  const owned = Object.values(players)
    .filter((p) => p.ownerId !== null && (p.team === f.home || p.team === f.away))
    .sort((x, y) => x.type - y.type || x.id - y.id);
  return (
    <article className="match" data-phase="pre">
      <MatchHead f={f}><time>{f.kickoff ? fmtTime(f.kickoff) : "?"}</time></MatchHead>
      <LeaguePlayers ids={owned.map((p) => p.id)} rivalId={rivalId} className="owned" row={(p, tone) => {
        const barred = loanedFrom(p) === (p.team === f.home ? f.away : f.home);
        return <PlayerButton key={p.id} id={p.id} data-tone={tone} data-off={barred || undefined}><PlayerIcon player={p} /><LeagueName p={p} tone={tone} />{barred && <small>מושאל, לא משחק</small>}</PlayerButton>;
      }} />
    </article>
  );
}

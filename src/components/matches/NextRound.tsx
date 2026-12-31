"use client";

import { useEffect } from "react";
import { dayKey, fmtDay, fmtTime } from "@/lib/format";
import { toneOf } from "@/lib/league/ownership";
import { loanedFrom } from "@/lib/transfers/transfers";
import type { PlayerLive, Round } from "@/lib/types";
import { useLeague, useLive } from "@/stores/league-provider";
import { Crest } from "@/components/shared/Crest";
import { ManagerName } from "@/components/shared/Owner";
import { PlayerIcon } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";
import { Pending } from "@/components/shared/ui";
import { OthersOfLeague } from "./OthersOfLeague";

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
        {round.opponentEntryId !== null && <div><dt>העימות שלי נגד</dt><dd><ManagerName entryId={round.opponentEntryId} /></dd></div>}
        {round.waivers && <div><dt>סבב ה-waiver</dt><dd>{fmtDay(round.waivers)}, {fmtTime(round.waivers)}</dd></div>}
        {round.deadline && <div><dt>נעילת ההרכב</dt><dd>{fmtDay(round.deadline)}, {fmtTime(round.deadline)}</dd></div>}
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
  const managers = useLive((d) => d.managers);
  const owned = Object.values(players)
    .filter((p) => p.ownerId !== null && (p.team === f.home || p.team === f.away))
    .sort((x, y) => x.type - y.type || x.id - y.id);
  const tones = Map.groupBy(owned, (p) => toneOf(p.ownerId, managers, rivalId));
  const duel = [...(tones.get("mine") ?? []), ...(tones.get("rival") ?? [])];
  const rest = tones.get("league") ?? [];
  const tag = (p: PlayerLive) => <Tag key={p.id} p={p} tone={toneOf(p.ownerId, managers, rivalId)} against={p.team === f.home ? f.away : f.home} />;
  return (
    <article className="match" data-phase="pre">
      <div className="match-score">
        <Crest team={f.home} /><span>{f.homeName}</span>
        <div className="num"><time>{f.kickoff ? fmtTime(f.kickoff) : "?"}</time></div>
        <span>{f.awayName}</span><Crest team={f.away} />
      </div>
      <div className="owned">{duel.length ? duel.map(tag) : <span className="empty">אף שחקן מהעימות שלך</span>}</div>
      <OthersOfLeague count={rest.length}><div className="owned">{rest.map(tag)}</div></OthersOfLeague>
    </article>
  );
}

function Tag({ p, tone, against }: { p: PlayerLive; tone: string; against: string }) {
  const openPlayer = useLeague((s) => s.openPlayer);
  const manager = useLive((d) => (p.ownerId === null ? undefined : d.managers[p.ownerId]?.manager));
  const barred = loanedFrom(p) === against;
  return (
    <button data-tone={tone} data-off={barred || undefined} onClick={() => openPlayer(p.id)}>
      <PlayerIcon player={p} /><bdi>{p.name}</bdi><PosTag type={p.type} id={p.id} />{tone === "league" && <small><bdi>{manager}</bdi></small>}{barred && <small>מושאל, לא משחק</small>}
    </button>
  );
}

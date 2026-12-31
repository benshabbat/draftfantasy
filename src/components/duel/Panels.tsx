"use client";

import { fmtAgo, fmtDay, fmtTime, signed } from "@/lib/format";
import { effectiveXI } from "@/lib/league/autosub";
import { pendingFor } from "@/lib/league/pending";
import type { Duel, Side } from "@/lib/types";
import { useLeague, useLive, useMyDuel } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { ManagerName, OwnerTag } from "@/components/shared/Owner";
import { PlayerName } from "@/components/shared/PlayerIcon";
import { PlayerRow } from "@/components/shared/PlayerRow";

export function DuelList({ duels, selected, onSelect }: { duels: Duel[]; selected?: string; onSelect?: (id: string) => void }) {
  return (
    <ul className="duels">
      {duels.map((d) => {
        const lead = Math.sign(d.a.projected - d.b.projected);
        const line = (s: Side, win: boolean) => (
          <span className="duel-line" data-lead={win || undefined} data-me={s.isMe || undefined}>
            <ManagerName entryId={s.entryId} />{s.toPlay > 0 && <small>נשארו {s.toPlay}</small>}<b className="num">{s.projected}</b>
          </span>
        );
        const body = <>{line(d.a, lead > 0)}{line(d.b, lead < 0)}</>;
        return <li key={d.id}>{onSelect ? <button aria-pressed={selected === d.id} onClick={() => onSelect(d.id)}>{body}</button> : <div>{body}</div>}</li>;
      })}
    </ul>
  );
}

/** מה עוד יכול להזיז את התוצאה בלי שער או בישול */
export function Stakes({ duel }: { duel: Duel }) {
  const players = useLive((d) => d.players);
  const list = (side: Side) =>
    effectiveXI(side.slots)
      .flatMap((s) => { const p = players[s.id]; return p ? pendingFor(p).filter((x) => x.kind !== "full").map((x) => ({ ...x, id: p.id })) : []; })
      .sort((a, b) => b.points - a.points);
  const sides = [{ side: duel.a, tone: "mine" }, { side: duel.b, tone: "rival" }].map((x) => ({ ...x, items: list(x.side) }));
  if (sides.every((s) => !s.items.length)) return <p className="empty">בזמן משחקים יופיעו כאן שער נקי, פעולות הגנה ובונוס שעוד יכולים להשתנות.</p>;
  return sides.filter((s) => s.items.length).map(({ side, tone, items }) => (
    <section key={tone} className="stake" data-side={tone}>
      <h3>{side.isMe ? "אצלי" : <>אצל <bdi>{side.manager}</bdi></>}</h3>
      {items.map((i) => (
        <PlayerRow key={`${i.id}${i.kind}`} id={i.id} note={i.text} end={<span dir="ltr" data-down={i.points < 0 || undefined}>{signed(i.points)}</span>} />
      ))}
    </section>
  ));
}

export function TopScorers() {
  const players = useLive((d) => d.players);
  const top = Object.values(players).filter((p) => p.points > 2 && p.phase !== "pre").sort((a, b) => b.points - a.points).slice(0, 8);
  if (!top.length) return <p className="empty">אף שחקן עוד לא עבר 2 נקודות במחזור הזה.</p>;
  return top.map((p) => <PlayerRow key={p.id} id={p.id} />);
}

export function Changes() {
  const changes = useLeague((s) => s.changes);
  const players = useLive((d) => d.players);
  const managers = useLive((d) => d.managers);
  const rival = useMyDuel()?.b.entryId;
  if (changes.length) {
    return changes.slice(0, 12).map((c) => <PlayerRow key={`${c.id}${c.at}`} id={c.playerId} note={<>{c.label}, {c.detail}, {fmtTime(c.at)}</>} />);
  }
  // לפני שקרה משהו חדש: מי כבר כבש או בישל, קודם אצלי, אחר כך אצל היריב
  const rank = (owner: number) => (managers[owner]?.isMe ? 0 : owner === rival ? 1 : 2);
  const rows = Object.values(players)
    .filter((p) => p.ownerId !== null && p.goals + p.assists > 0)
    .sort((a, b) => rank(a.ownerId!) - rank(b.ownerId!) || b.points - a.points);
  if (!rows.length) return <p className="empty">שערים ובישולים יופיעו כאן ברגע שהם קורים.</p>;
  return rows.slice(0, 8).map((p) => {
    const did = [p.goals && (p.goals > 1 ? `${p.goals} שערים` : "שער"), p.assists && (p.assists > 1 ? `${p.assists} בישולים` : "בישול")].filter(Boolean).join(" ו");
    return <PlayerRow key={p.id} id={p.id} note={<>{did}, <OwnerTag ownerId={p.ownerId} /></>} />;
  });
}

/** עמודה לכל מספר. "1-0-0" ברצף נקרא הפוך בעברית, וניצחון נראה כמו הפסד. */
export function LeagueTable() {
  const table = useLive((d) => d.table);
  const gw = useLive((d) => d.gw);
  const over = useLive((d) => d.fixtures.every((f) => f.phase === "done"));
  const official = useLive((d) => d.duels.every((x) => x.finished));
  return (
    <>
      <h2>{over ? `הטבלה אחרי מחזור ${gw}` : "הטבלה אם המחזור נגמר עכשיו"}</h2>
      <table className="table standings">
        <thead><tr>
          <th scope="col"><span className="sr">מקום</span></th><th scope="col">מנג&apos;ר</th>
          <th scope="col" title="ניצחונות">נצ&apos;</th><th scope="col" title="תוצאות תיקו">ת&apos;</th><th scope="col" title="הפסדים">הפ&apos;</th>
          <th scope="col" title="נקודות שצבר">בעד</th><th scope="col" title="נקודות שצברו נגדו">נגד</th><th scope="col">נק&apos;</th>
        </tr></thead>
        <tbody>
          {table.map((r, i) => (
            <tr key={r.leagueEntryId} data-me={r.isMe || undefined}>
              <td>{i + 1}</td><th scope="row"><ManagerName entryId={r.entryId} /></th>
              <td>{r.won}</td><td>{r.drawn}</td><td>{r.lost}</td><td>{r.pointsFor}</td><td>{r.pointsAgainst}</td><td><b className="num">{r.total}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
      {over && !official && <p className="xi-hint">FPL עוד לא סגרו את המחזור. הטבלה כוללת בונוסים וחילופים אוטומטיים צפויים, ועוד יכול להיות תיקון קטן.</p>}
    </>
  );
}

export function Moves() {
  const moves = useLive((d) => d.moves);
  if (!moves.length) return <p className="empty">עוד לא היו חילופים בליגה.</p>;
  return (
    <ul className="moves">
      {moves.slice(0, 14).map((m) => (
        <li key={m.id} data-me={m.isMe || undefined}>
          <span><strong><ManagerName entryId={m.entryId} /></strong><small>{m.kind === "waiver" ? "waiver" : "שחקן פנוי"}, {fmtAgo(m.at)}</small></span>
          <p><b className="in"><PlayerName id={m.inId} name={m.inName} /></b> במקום <PlayerName id={m.outId} name={m.outName} /></p>
        </li>
      ))}
    </ul>
  );
}

export function NextUp() {
  const n = useLive((d) => d.next);
  if (!n) return null;
  return (
    <dl className="next">
      {n.waivers && <div><dt>ה-waiver הבא</dt><dd>{fmtDay(n.waivers)}, {fmtTime(n.waivers)}</dd></div>}
      {n.deadline && <div><dt>נעילת הרכב, מחזור {n.gw}</dt><dd>{fmtDay(n.deadline)}, {fmtTime(n.deadline)}</dd></div>}
      {n.opponentEntryId !== null && <div><dt>היריב הבא</dt><dd><ManagerName entryId={n.opponentEntryId} /></dd></div>}
    </dl>
  );
}

/** שחקנים שסומנו בכוכב בכרטיס השחקן */
export function Watching() {
  const watch = useSettings((s) => s.watch);
  const players = useLive((d) => d.players);
  const openSearch = useLeague((s) => s.openSearch);
  const list = watch.filter((id) => players[id]);
  if (!list.length) {
    return (
      <div className="empty">
        <p>שחקנים שתסמן בכוכב יופיעו כאן, גם אם הם פנויים או של יריב.</p>
        <button className="ghost" onClick={() => openSearch()}>חיפוש שחקן</button>
      </div>
    );
  }
  return list.map((id) => <PlayerRow key={id} id={id} />);
}

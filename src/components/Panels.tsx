"use client";

import { fmtAgo, fmtDay, fmtTime } from "@/lib/format";
import type { Duel } from "@/lib/types";
import { useLeague, useLive, useMyDuel } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";

export function DuelList({ duels, selected, onSelect }: { duels: Duel[]; selected?: string; onSelect?: (id: string) => void }) {
  const row = (d: Duel) => {
    const lead = Math.sign(d.a.projected - d.b.projected);
    const body = (
      <>
        <span className="n" data-lead={lead > 0 || undefined}>{d.a.manager}</span>
        <span className="s"><b data-lead={lead > 0 || undefined}>{d.a.projected}</b><i>:</i><b data-lead={lead < 0 || undefined}>{d.b.projected}</b></span>
        <span className="n" data-lead={lead < 0 || undefined}>{d.b.manager}</span>
        <small>נשארו לשחק <bdi>{d.a.toPlay}</bdi> מול <bdi>{d.b.toPlay}</bdi></small>
      </>
    );
    return (
      <li key={d.id}>
        {onSelect ? <button aria-pressed={selected === d.id} onClick={() => onSelect(d.id)}>{body}</button> : <div>{body}</div>}
      </li>
    );
  };
  return <ul className="duels">{duels.map(row)}</ul>;
}

export function TopScorers() {
  const openPlayer = useLeague((s) => s.openPlayer);
  const players = useLive((d) => d.players);
  const managers = useLive((d) => d.managers);
  const top = Object.values(players)
    .filter((p) => p.points > 2 && p.phase !== "pre")
    .sort((a, b) => b.points - a.points)
    .slice(0, 8);
  if (!top.length) return <p className="empty">אף שחקן עוד לא עבר 2 נקודות במחזור הזה.</p>;
  return (
    <ul className="rank">
      {top.map((p) => {
        const o = p.ownerId ? managers[p.ownerId] : null;
        return (
          <li key={p.id}>
            <button onClick={() => openPlayer(p.id)} data-mine={o?.isMe || undefined}>
              <b>{p.points}</b><bdi>{p.name}</bdi>
              <small>{o ? (o.isMe ? "שלי" : o.manager) : p.locked ? "פנוי, נעול" : "פנוי"}</small>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function Changes() {
  const changes = useLeague((s) => s.changes);
  if (!changes.length) return <SoFar />;
  return (
    <ol className="feed">
      {changes.slice(0, 10).map((c) => (
        <li key={`${c.id}${c.at}`} data-tone={c.tone}><time>{fmtTime(c.at)}</time><span>{c.text}<small>{c.detail}</small></span></li>
      ))}
    </ol>
  );
}

/** לפני שקרה משהו חדש: מי כבר כבש או בישל, קודם אצלי, אחר כך אצל היריב. */
function SoFar() {
  const players = useLive((d) => d.players);
  const managers = useLive((d) => d.managers);
  const rival = useMyDuel()?.b.entryId;
  const rows = Object.values(players)
    .filter((p) => p.ownerId !== null && p.goals + p.assists > 0)
    .map((p) => ({ p, owner: managers[p.ownerId!], tone: managers[p.ownerId!]?.isMe ? "mine" : p.ownerId === rival ? "rival" : "league" }))
    .sort((a, b) => ["mine", "rival", "league"].indexOf(a.tone) - ["mine", "rival", "league"].indexOf(b.tone) || b.p.points - a.p.points);
  return (
    <>
      <p className="sofar">{rows.length ? "מי כבר תרם שער או בישול. עדכונים חדשים יופיעו כאן." : "שערים ובישולים יופיעו כאן ברגע שהם קורים."}</p>
      <ul className="feed">
        {rows.slice(0, 7).map(({ p, owner, tone }) => (
          <li key={p.id} data-tone={tone}>
            <time><bdi>{p.minutes}′</bdi></time>
            <span><bdi>{p.name}</bdi><small>{[p.goals && (p.goals > 1 ? `${p.goals} שערים` : "שער"), p.assists && (p.assists > 1 ? `${p.assists} בישולים` : "בישול")].filter(Boolean).join(" ו")}, {owner?.isMe ? "שלך" : owner?.manager}</small></span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function LeagueTable() {
  const table = useLive((d) => d.table);
  return (
    <div className="scroll-x">
      <table className="table">
        <thead><tr><th scope="col">מקום</th><th scope="col">מנג&apos;ר</th><th scope="col">נצ&apos;</th><th scope="col">תיקו</th><th scope="col">הפ&apos;</th><th scope="col">בעד</th><th scope="col">נק&apos;</th></tr></thead>
        <tbody>
          {table.map((r, i) => (
            <tr key={r.leagueEntryId} data-me={r.isMe || undefined}>
              <td>{i + 1}</td><th scope="row"><bdi>{r.manager}</bdi></th><td>{r.won}</td><td>{r.drawn}</td><td>{r.lost}</td><td>{r.pointsFor}</td><td><b>{r.total}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Moves() {
  const moves = useLive((d) => d.moves);
  if (!moves.length) return <p className="empty">עוד לא היו חילופים בליגה.</p>;
  return (
    <ul className="moves">
      {moves.slice(0, 12).map((m) => (
        <li key={m.id} data-me={m.isMe || undefined}>
          <strong>{m.manager}</strong>
          <span>לקח את <bdi>{m.inName}</bdi> במקום <bdi>{m.outName}</bdi></span>
          <small suppressHydrationWarning>{m.kind === "waiver" ? "waiver" : "שחקן פנוי"}, {fmtAgo(m.at)}</small>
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
      {n.opponent && <div><dt>היריב הבא</dt><dd><bdi>{n.opponent}</bdi></dd></div>}
    </dl>
  );
}

/** שחקנים שסומנו בכוכב בחלון השחקן */
export function Watching() {
  const watch = useSettings((s) => s.watch);
  const players = useLive((d) => d.players);
  const managers = useLive((d) => d.managers);
  const openPlayer = useLeague((s) => s.openPlayer);
  const list = watch.flatMap((id) => players[id] ?? []);
  if (!list.length) return <p className="empty">לחיצה על שחקן ואז על ״מעקב״ תוסיף אותו לכאן, גם אם הוא פנוי או של יריב.</p>;
  return (
    <ul className="rank">
      {list.map((p) => {
        const o = p.ownerId ? managers[p.ownerId] : null;
        return (
          <li key={p.id}>
            <button onClick={() => openPlayer(p.id)} data-mine={o?.isMe || undefined}>
              <b>{p.phase === "pre" ? "–" : p.points}</b><bdi>{p.name}</bdi>
              <small>{o ? (o.isMe ? "שלי" : o.manager) : p.locked ? "פנוי, נעול" : "פנוי"}</small>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

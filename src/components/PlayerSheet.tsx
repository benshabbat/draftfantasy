"use client";

import { useEffect, useRef } from "react";
import { fmtTime, POS_NAME, signed, STAT_NAME, STATUS_NAME } from "@/lib/format";
import { pendingFor } from "@/lib/pending";
import type { PlayerLive } from "@/lib/types";
import { useLeague } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";

export function PlayerSheet() {
  const player = useLeague((s) => (s.playerId === null ? null : s.data?.players[s.playerId] ?? null));
  const close = useLeague((s) => s.closePlayer);
  const ref = useRef<HTMLDialogElement>(null);
  const open = player !== null;

  useEffect(() => {
    const d = ref.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} className="sheet" onClose={close} onClick={(e) => e.target === e.currentTarget && close()} aria-label={player?.name}>
      {player && <Details p={player} />}
    </dialog>
  );
}

function Details({ p }: { p: PlayerLive }) {
  const owner = useLeague((s) => (p.ownerId ? s.data?.managers[p.ownerId] : undefined));
  const close = useLeague((s) => s.closePlayer);
  const watched = useSettings((s) => s.watch.includes(p.id));
  const toggleWatch = useSettings((s) => s.toggleWatch);
  const pending = pendingFor(p);

  return (
    <div>
      <header>
        <div>
          <h2><bdi>{p.name}</bdi></h2>
          <p>{POS_NAME[p.type]} ב-<bdi>{p.team}</bdi>, {owner ? (owner.isMe ? "אצלך" : `אצל ${owner.manager}`) : p.locked ? "פנוי, נעול עד ה-waiver" : "פנוי"}</p>
        </div>
        <b>{p.phase === "pre" ? "–" : p.points}</b>
      </header>
      {p.opponent && (
        <p className="sheet-match">
          נגד <bdi>{p.opponent}</bdi> {p.home ? "בבית" : "בחוץ"}{p.phase === "pre" && p.kickoff ? `, ב-${fmtTime(p.kickoff)}` : ""}
        </p>
      )}
      {p.breakdown.length > 0 && (
        <dl aria-label="ממה מורכב הניקוד">
          {p.breakdown.map((l) => (
            <div key={l.stat}>
              <dt>{l.stat === "bonus" && p.phase === "live" ? "בונוס זמני" : STAT_NAME[l.stat] ?? l.stat}{l.stat !== "bonus" && l.stat !== "clean_sheets" && <small> {l.value}</small>}</dt>
              <dd dir="ltr">{signed(l.points)}</dd>
            </div>
          ))}
        </dl>
      )}
      {p.phase !== "pre" && p.minutes === 0 && <p>{p.phase === "live" ? "עוד לא עלה לדשא." : "לא שיחק."}</p>}
      {pending.length > 0 && (
        <>
          <h3>מה עוד יכול להשתנות</h3>
          <ul className="sheet-pending">
            {pending.map((x) => <li key={x.kind}><b dir="ltr" data-down={x.points < 0 || undefined}>{signed(x.points)}</b> {x.text}</li>)}
          </ul>
        </>
      )}
      <p className="sheet-season">העונה: {p.total} נקודות, כושר {p.form.toFixed(1)}</p>
      {STATUS_NAME[p.status] && <p className="sheet-news">{STATUS_NAME[p.status]}{p.news && <bdi dir="ltr">{p.news}</bdi>}</p>}
      <footer>
        <button className="solid" aria-pressed={watched} onClick={() => toggleWatch(p.id)}>{watched ? "הפסקת מעקב" : "מעקב"}</button>
        <button className="ghost" onClick={close} autoFocus>סגירה</button>
      </footer>
    </div>
  );
}

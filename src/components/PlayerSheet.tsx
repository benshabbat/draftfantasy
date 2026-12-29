"use client";

import { useEffect, useRef } from "react";
import { fmtTime, POS_NAME, STATUS_NAME } from "@/lib/format";
import { useLive } from "./LiveProvider";

export function PlayerSheet() {
  const { state, playerId, closePlayer } = useLive();
  const ref = useRef<HTMLDialogElement>(null);
  const p = playerId === null ? null : state?.players[playerId] ?? null;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (p && !d.open) d.showModal();
    if (!p && d.open) d.close();
  }, [p]);

  const owner = p?.ownerId ? state?.managers[p.ownerId] : null;
  const rows: [string, number | string][] = p
    ? ([
        ["דקות", p.minutes], ["שערים", p.goals], ["בישולים", p.assists], ["שער נקי", p.cleanSheet ? "כן" : 0], ["הצלות", p.saves],
        ["פעולות הגנה", p.defActions], ["בונוס", p.bonus], ["צהוב", p.yellow], ["אדום", p.red], ["פנדל נעצר", p.penSaved],
        ["פנדל הוחמץ", p.penMissed], ["שער עצמי", p.ownGoals],
      ] as [string, number | string][]).filter(([k, v]) => v !== 0 || k === "דקות")
    : [];

  return (
    <dialog ref={ref} className="sheet" onClose={closePlayer} onClick={(e) => e.target === ref.current && closePlayer()} aria-label={p?.name}>
      {p && (
        <div>
          <header>
            <div>
              <h2 dir="ltr">{p.name}</h2>
              <p>{POS_NAME[p.type]} ב-<bdi>{p.team}</bdi>, {owner ? (owner.isMe ? "אצלך" : `אצל ${owner.manager}`) : p.locked ? "פנוי, נעול עד ה-waiver" : "פנוי"}</p>
            </div>
            <b>{p.phase === "pre" ? "–" : p.points}</b>
          </header>
          {p.opponent && (
            <p className="sheet-match">
              נגד <bdi>{p.opponent}</bdi> {p.home ? "בבית" : "בחוץ"}{p.phase === "pre" && p.kickoff ? `, ב-${fmtTime(p.kickoff)}` : ""}
            </p>
          )}
          {p.phase !== "pre" && <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          <p className="sheet-season">העונה: {p.total} נקודות, כושר {p.form.toFixed(1)}</p>
          {STATUS_NAME[p.status] && <p className="sheet-news">{STATUS_NAME[p.status]}{p.news && <bdi dir="ltr">{p.news}</bdi>}</p>}
          <button className="ghost" onClick={closePlayer} autoFocus>סגירה</button>
        </div>
      )}
    </dialog>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { fmtTime, signed, STAT_NAME, STATUS_NAME } from "@/lib/format";
import { MOVE_NAME, moveFor } from "@/lib/january";
import { pendingFor } from "@/lib/pending";
import type { PlayerLive } from "@/lib/types";
import { useLeague, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { Crest, TeamName } from "./Crest";
import { Icon } from "./icons";
import { DUTY_NAME } from "@/lib/set-pieces";
import { easeLevel } from "@/lib/strength";
import { PlayerIcon } from "./PlayerIcon";
import { PosTag } from "./PosTag";

/** מגירה מהצד במחשב, גיליון מלמטה בטלפון */
export function PlayerSheet() {
  const player = usePlayer(useLeague((s) => s.playerId));
  const close = useLeague((s) => s.closePlayer);
  const ref = useRef<HTMLDialogElement>(null);
  const open = player !== undefined;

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
  const upcoming = useLeague((s) => s.data?.upcoming[p.teamId]);
  const close = useLeague((s) => s.closePlayer);
  const watched = useSettings((s) => s.watch.includes(p.id));
  const toggleWatch = useSettings((s) => s.toggleWatch);
  const kept = useSettings((s) => s.keep.includes(p.id));
  const toggleKeep = useSettings((s) => s.toggleKeep);
  const pending = pendingFor(p);
  const move = moveFor(p);
  const played = p.phase !== "pre" && p.phase !== "none";

  return (
    <div>
      <div className="sheet-tools">
        <button className="icon-btn" onClick={close} aria-label="סגירה" autoFocus><Icon name="close" /></button>
        <button className="watch-btn" aria-pressed={watched} onClick={() => toggleWatch(p.id)}><Icon name="star" filled={watched} />{watched ? "במעקב" : "מעקב"}</button>
      </div>
      <header>
        <PlayerIcon player={p} />
        <div>
          <h2><bdi>{p.name}</bdi></h2>
          <p className="sheet-team"><PosTag type={p.type} /><TeamName team={p.team} /></p>
        </div>
        <span className="owner" data-tone={owner ? (owner.isMe ? "mine" : "league") : "free"}>{owner ? (owner.isMe ? "שלי" : <>של <bdi>{owner.manager}</bdi></>) : p.locked ? "פנוי, נעול עד ה-waiver" : "פנוי"}</span>
      </header>

      {STATUS_NAME[p.status] && <p className="sheet-news"><strong>{STATUS_NAME[p.status]}</strong>{p.news && <bdi dir="ltr">{p.news}</bdi>}</p>}

      <dl className="facts">
        <div><dt>במחזור</dt><dd className="num">{played ? p.points : "–"}</dd></div>
        <div><dt>העונה</dt><dd className="num">{p.total}</dd></div>
        <div><dt>כושר</dt><dd className="num">{p.form.toFixed(1)}</dd></div>
      </dl>

      {p.opponent && (
        <section>
          <h3>{p.home ? "בבית" : "בחוץ"} נגד <TeamName team={p.opponent} />{p.phase === "pre" && p.kickoff ? `, ב-${fmtTime(p.kickoff)}` : ""}</h3>
          {p.breakdown.length > 0 && (
            <dl className="lines" aria-label="ממה מורכב הניקוד">
              {p.breakdown.map((l) => (
                <div key={l.stat}>
                  <dt>{l.stat === "bonus" && p.phase === "live" ? "בונוס זמני" : STAT_NAME[l.stat] ?? l.stat}{l.stat !== "bonus" && l.stat !== "clean_sheets" && <small> {l.value}</small>}</dt>
                  <dd dir="ltr" data-down={l.points < 0 || undefined}>{signed(l.points)}</dd>
                </div>
              ))}
            </dl>
          )}
          {played && p.minutes === 0 && <p className="empty">{p.phase === "live" ? "עוד לא עלה לדשא." : "לא שיחק."}</p>}
        </section>
      )}

      {p.duties.length > 0 && (
        <section>
          <h3>כדורים נייחים</h3>
          <ul className="duty-lines">
            {p.duties.map((d) => (
              <li key={d.kind}><Icon name={d.kind} />{DUTY_NAME[d.kind]}<span data-acting={d.acting || undefined}>{d.acting ? (d.order === 1 ? "הבועט הראשון" : "בועט כרגע, במקום פצוע או מושעה") : `מקום ${d.order} בתור`}</span></li>
            ))}
          </ul>
        </section>
      )}

      {move && (
        <section className="sheet-move">
          <h3>שוק ההעברות: {MOVE_NAME[move.stage]}</h3>
          <p>{move.note} <a href={move.source.url} target="_blank" rel="noreferrer">{move.source.name}</a></p>
        </section>
      )}

      {pending.length > 0 && (
        <section>
          <h3>מה עוד יכול להשתנות</h3>
          <dl className="lines">
            {pending.map((x) => <div key={x.kind}><dt>{x.text}</dt><dd dir="ltr" data-down={x.points < 0 || undefined}>{signed(x.points)}</dd></div>)}
          </dl>
        </section>
      )}

      {upcoming && upcoming.length > 0 && (
        <section>
          <h3>המשחקים הבאים</h3>
          <ol className="upcoming">
            {upcoming.slice(0, 3).map((u) => (
              <li key={`${u.gw}${u.opponent}`} data-ease={easeLevel(p.type <= 2 ? u.easeDef : u.easeAtk)}><small>מחזור {u.gw}</small><Crest team={u.opponent} /><strong><bdi>{u.opponent}</bdi></strong><span>{u.home ? "בבית" : "בחוץ"}</span></li>
            ))}
          </ol>
        </section>
      )}
      {owner?.isMe && (
        <label className="keep"><input type="checkbox" checked={kept} onChange={() => toggleKeep(p.id)} />לא להציע להחליף אותו בעמוד השוק</label>
      )}
    </div>
  );
}

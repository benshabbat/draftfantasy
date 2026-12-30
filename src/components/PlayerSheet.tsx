"use client";

import { readAvailability } from "@/lib/availability";
import { fmtAgo, fmtTime, signed, STAT_NAME, STATUS_NAME } from "@/lib/format";
import { pendingFor } from "@/lib/pending";
import { DUTY_NAME } from "@/lib/set-pieces";
import { STAGE_NAME, transferFor } from "@/lib/transfers";
import type { PlayerLive } from "@/lib/types";
import { useLeague, useOwner, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { TeamName } from "./Crest";
import { Icon } from "./icons";
import { NextFixtures } from "./NextFixtures";
import { OwnerTag } from "./Owner";
import { PlayerIcon } from "./PlayerIcon";
import { PlayerSeason } from "./PlayerSeason";
import { PosTag } from "./PosTag";
import { Modal } from "./ui";

/** מגירה מהצד במחשב, גיליון מלמטה בטלפון */
export function PlayerSheet() {
  const player = usePlayer(useLeague((s) => s.playerId));
  const close = useLeague((s) => s.closePlayer);
  return <Modal open={player !== undefined} onClose={close} className="sheet" label={player?.name}>{player && <Details p={player} />}</Modal>;
}

function Details({ p }: { p: PlayerLive }) {
  const { owner, tone } = useOwner(p.ownerId);
  const close = useLeague((s) => s.closePlayer);
  const watched = useSettings((s) => s.watch.includes(p.id));
  const toggleWatch = useSettings((s) => s.toggleWatch);
  const kept = useSettings((s) => s.keep.includes(p.id));
  const toggleKeep = useSettings((s) => s.toggleKeep);
  const pending = pendingFor(p);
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
        <span className="owner" data-tone={tone}><OwnerTag ownerId={p.ownerId} locked={p.locked} /></span>
      </header>

      <Availability p={p} />

      <dl className="facts">
        <div><dt>במחזור</dt><dd className="num">{played ? p.points : "–"}</dd></div>
        <div><dt>העונה</dt><dd className="num">{p.total}</dd></div>
        <div><dt>כושר</dt><dd className="num">{p.form.toFixed(1)}</dd></div>
      </dl>

      {p.opponent && (
        <section>
          <h3>{p.home ? "בבית" : "בחוץ"} נגד <TeamName team={p.opponent} />{p.phase === "pre" && p.kickoff ? `, ב-${fmtTime(p.kickoff)}` : ""}</h3>
          <Lines label="ממה מורכב הניקוד" items={p.breakdown.map((l) => ({
            key: l.stat, points: l.points,
            text: <>{l.stat === "bonus" && p.phase === "live" ? "בונוס זמני" : STAT_NAME[l.stat] ?? l.stat}{l.stat !== "bonus" && l.stat !== "clean_sheets" && <small> {l.value}</small>}</>,
          }))} />
          {played && p.minutes === 0 && <p className="empty">{p.phase === "live" ? "עוד לא עלה לדשא." : "לא שיחק."}</p>}
        </section>
      )}
      {pending.length > 0 && (
        <section><h3>מה עוד יכול להשתנות</h3><Lines label="מה עוד יכול להשתנות" items={pending.map((x) => ({ key: x.kind, points: x.points, text: x.text }))} /></section>
      )}

      <PlayerSeason p={p} />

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

      <section><h3>המשחקים הבאים</h3><NextFixtures player={p} large /></section>
      <Reports p={p} />

      {owner?.isMe && (
        <label className="keep"><input type="checkbox" checked={kept} onChange={() => toggleKeep(p.id)} />לא להציע להחליף אותו בעמוד השוק</label>
      )}
    </div>
  );
}

function Availability({ p }: { p: PlayerLive }) {
  if (p.status === "a") return null;
  const news = readAvailability(p.news);
  return (
    <p className="sheet-news">
      <strong>{STATUS_NAME[p.status] ?? "עדכון"}</strong>
      {news.text && <bdi dir={news.translated ? "rtl" : "ltr"}>{news.text}</bdi>}
      {p.newsAt && <small>עודכן {fmtAgo(p.newsAt)}</small>}
    </p>
  );
}

/** מה כותבים עליו: המעבר שנחקר והכותרות האחרונות */
function Reports({ p }: { p: PlayerLive }) {
  const headlines = useLeague((s) => s.news?.items)?.filter((i) => i.players.some((x) => x.id === p.id)).slice(0, 3) ?? [];
  const transfer = transferFor(p);
  if (!transfer && !headlines.length) return null;
  return (
    <section className="reports">
      <h3>{transfer ? `שוק ההעברות: ${STAGE_NAME[transfer.stage]}` : "בכותרות"}</h3>
      {transfer && <p>{transfer.note} <a href={transfer.source.url} target="_blank" rel="noreferrer">{transfer.source.name}</a></p>}
      {headlines.map((i) => (
        <p key={i.id}><a href={i.url} target="_blank" rel="noreferrer" dir="ltr" lang="en">{i.title}</a> <small>{i.source}{i.at && `, ${fmtAgo(i.at)}`}</small></p>
      ))}
    </section>
  );
}

function Lines({ items, label }: { items: { key: string; text: React.ReactNode; points: number }[]; label: string }) {
  if (!items.length) return null;
  return (
    <dl className="lines" aria-label={label}>
      {items.map((x) => <div key={x.key}><dt>{x.text}</dt><dd dir="ltr" data-down={x.points < 0 || undefined}>{signed(x.points)}</dd></div>)}
    </dl>
  );
}

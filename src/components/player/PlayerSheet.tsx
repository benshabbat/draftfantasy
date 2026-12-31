"use client";

import { useState } from "react";
import { fmtNum, fmtTime, statusName, venueAt } from "@/lib/format";
import { hasStarted } from "@/lib/league/fixtures";
import { pendingFor } from "@/lib/league/pending";
import { canPlay, readAvailability } from "@/lib/player/availability";
import { partIn, roleOf } from "@/lib/player/role";
import { DUTY_NAME, dutyText } from "@/lib/player/set-pieces";
import { spotDetail } from "@/lib/player/spots";
import { sourcesOf, STAGE_NAME } from "@/lib/transfers/transfers";
import type { PlayerLive } from "@/lib/types";
import { useLeague, useOwner, usePlayer, useTransferOf } from "@/stores/league-provider";
import { useSettings, useWatch } from "@/stores/settings-store";
import { TeamName } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";
import { NextFixtures } from "@/components/shared/NextFixtures";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerIcon } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";
import { RoleTag } from "@/components/shared/RoleTag";
import { Ago, Byline, Fact, Headline, Lines, Min, Sources } from "@/components/shared/text";
import { CloseButton, Modal } from "@/components/shared/ui";
import { PointLines } from "./GameStory";
import { PlayerFull } from "./PlayerFull";
import { PlayerSeason } from "./PlayerSeason";

/** מגירה מהצד במחשב, גיליון מלמטה בטלפון */
export function PlayerSheet() {
  const player = usePlayer(useLeague((s) => s.playerId));
  const close = useLeague((s) => s.closePlayer);
  // לפי המספר, כדי שמעבר לשחקן אחר לא ישאיר את החלון המלא פתוח
  const [fullId, setFullId] = useState<number | null>(null);
  const full = player !== undefined && fullId === player.id;
  const closeFull = () => setFullId(null);
  return (
    <>
      <Modal open={player !== undefined} onClose={() => { closeFull(); close(); }} className="sheet" label={player?.name}>
        {player && <Details p={player} onMore={() => setFullId(player.id)} />}
      </Modal>
      <Modal open={full} onClose={closeFull} className="full" label={player && `כל המשחקים של ${player.name}`}>
        {full && <PlayerFull p={player} onClose={closeFull} />}
      </Modal>
    </>
  );
}

function Details({ p, onMore }: { p: PlayerLive; onMore: () => void }) {
  const { owner, tone } = useOwner(p.ownerId);
  const close = useLeague((s) => s.closePlayer);
  const compare = useLeague((s) => s.compare);
  const setCompare = useLeague((s) => s.setCompare);
  const [watched, toggleWatch] = useWatch(p.id);
  const kept = useSettings((s) => s.keep.includes(p.id));
  const toggleKeep = useSettings((s) => s.toggleKeep);
  const pending = pendingFor(p);
  const played = hasStarted(p);

  return (
    <div>
      <div className="sheet-tools">
        <CloseButton onClick={close} />
        <button className="watch-btn" onClick={() => setCompare([...compare, p.id])}><Icon name="compare" />השוואה</button>
        <button className="watch-btn" aria-pressed={watched} onClick={toggleWatch}><Icon name="star" filled={watched} />{watched ? "במעקב" : "מעקב"}</button>
      </div>
      <header>
        <PlayerIcon player={p} />
        <div>
          <h2><bdi>{p.name}</bdi></h2>
          <p className="sheet-team"><PosTag type={p.type} id={p.id} /><TeamName team={p.team} /></p>
        </div>
        <span className="owner" data-tone={tone}><OwnerTag ownerId={p.ownerId} locked={p.locked} /></span>
      </header>

      <Availability p={p} />
      <Status p={p} />

      <dl className="facts">
        <Fact label="במחזור" className="num">{played ? p.points : "–"}</Fact>
        <Fact label="דקות" className="num">{played ? p.minutes : "–"}</Fact>
        <Fact label="העונה" className="num">{p.total}</Fact>
        <Fact label="כושר" className="num">{p.form.toFixed(1)}</Fact>
      </dl>

      {p.opponent && (
        <section>
          <h3>{venueAt(p.home)} נגד <TeamName team={p.opponent} />{p.phase === "pre" && p.kickoff ? `, ב-${fmtTime(p.kickoff)}` : ""}</h3>
          <PointLines label="ממה מורכב הניקוד" list={p.breakdown} live={p.phase === "live"} />
          {played && p.minutes === 0 && <p className="empty">{p.phase === "live" ? "עוד לא עלה לדשא." : "לא שיחק."}</p>}
        </section>
      )}
      {pending.length > 0 && (
        <section><h3>מה עוד יכול להשתנות</h3><Lines label="מה עוד יכול להשתנות" items={pending.map((x) => ({ key: x.kind, points: x.points, text: x.text }))} /></section>
      )}

      <PlayerSeason p={p} onMore={onMore} />

      {p.duties.length > 0 && (
        <section>
          <h3>כדורים נייחים</h3>
          <ul className="duty-lines lined">
            {p.duties.map((d) => (
              <li key={d.kind}><Icon name={d.kind} />{DUTY_NAME[d.kind]}<span data-acting={d.acting || undefined}>{dutyText(d)}</span></li>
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

/** האם הוא פותח קבוע, ומה עשה בחמשת המשחקים האחרונים */
function Status({ p }: { p: PlayerLive }) {
  const role = roleOf(p);
  const spot = useLeague((s) => s.spots[p.id]);
  return (
    <section className="standing">
      <h3>{role && canPlay(p.status) ? <RoleTag p={p} /> : "כמה הוא משחק"}</h3>
      {spot && p.type !== 1 && <p>{spotDetail(spot)}.</p>}
      <p>
        {role && `${role.detail}. `}
        {p.starts !== null && `העונה: ${p.starts} פעמים בהרכב`}{p.seasonMinutes !== null && `, ${fmtNum(p.seasonMinutes)} דקות`}
      </p>
      {role && (
        <ol>
          {p.recent!.map((g) => (
            <li key={g.gw} data-on={partIn(g).on}><b className="num"><Min n={g.minutes} /></b><small>{partIn(g).text}</small><small>מחזור {g.gw}</small></li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Availability({ p }: { p: PlayerLive }) {
  if (p.status === "a") return null;
  const news = readAvailability(p.news);
  return (
    <p className="sheet-news">
      <strong>{statusName(p.status)}</strong>
      {news.text && <bdi dir={news.translated ? "rtl" : "ltr"}>{news.text}</bdi>}
      {p.newsAt && <small>עודכן <Ago at={p.newsAt} /></small>}
    </p>
  );
}

/** מה כותבים עליו: המעבר שנחקר והכותרות האחרונות */
function Reports({ p }: { p: PlayerLive }) {
  const headlines = useLeague((s) => s.news?.items)?.filter((i) => i.players.some((x) => x.id === p.id)).slice(0, 3) ?? [];
  const transfer = useTransferOf(p.id);
  if (!transfer && !headlines.length) return null;
  return (
    <section className="reports">
      <h3>{transfer ? `שוק ההעברות: ${STAGE_NAME[transfer.stage]}` : "בכותרות"}</h3>
      {transfer && <p>{transfer.was ? "השלב עודכן לבד לפי הכותרות." : transfer.note} <Sources list={sourcesOf(transfer)} /></p>}
      {headlines.map((i) => <p key={i.id}><Headline item={i} /> <small><Byline item={i} /></small></p>)}
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { fmtAgo } from "@/lib/format";
import { FILTERS, passes, type Filter } from "@/lib/league/ownership";
import { playerPhotos } from "@/lib/player/player-photos";
import { fold } from "@/lib/text";
import { byStage, GROUPS, groupOf, sourcesOf, STAGE_NAME, track, trending, type Group, type Signal, type Tracked } from "@/lib/transfers/transfers";
import type { LiveTransfer } from "@/lib/types";
import { useFilterContext, useLeague, useLive, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { TeamName } from "@/components/shared/Crest";
import { FeedItem } from "@/components/shared/FeedItem";
import { FootballImage } from "@/components/shared/FootballImage";
import { Icon } from "@/components/shared/icons";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerName } from "@/components/shared/PlayerIcon";
import { PosTag } from "@/components/shared/PosTag";
import { Segmented, Sources } from "@/components/shared/ui";
import { NewsBoard } from "./News";
import { SigningList } from "./Signings";
import { UpdateList } from "./Updates";

type View = "signings" | "updates" | "tracker" | "news";
const VIEWS: { id: View; label: string }[] = [{ id: "signings", label: "חתימות" }, { id: "updates", label: "עדכונים" }, { id: "tracker", label: "מעקב מעברים" }, { id: "news", label: "כותרות" }];
const SIGNAL_NAME: Record<NonNullable<Signal>, string> = { closing: "הכותרת מדברת על סגירה", blocked: "הכותרת מדברת על עצירה" };

export function TransfersView() {
  const [view, setView] = useState<View>("updates");
  const filter = useSettings((s) => s.filter);
  const setFilter = useSettings((s) => s.setFilter);
  const loaded = useSettings((s) => s.loaded);
  const markSeen = useSettings((s) => s.markSeen);
  // הקישור ממסך הבית פותח ישר את החתימות
  useEffect(() => { if (location.hash === "#signings") setView("signings"); }, []);
  const ready = useLeague((s) => s.market !== null);
  useEffect(() => { if (loaded && ready) markSeen(); }, [loaded, ready, markSeen]);

  return (
    <div className="split">
      <div>
        <h1>מעברים ועדכונים</h1>
        <div className="toolbar">
          <Segmented label="תצוגה" options={VIEWS} value={view} onChange={setView} />
          {view !== "signings" && <Segmented<Filter> label="של מי" options={FILTERS} value={filter} onChange={setFilter} />}
        </div>
        {view === "signings" && <div className="panel"><SigningList /></div>}
        {view === "updates" && <div className="panel"><UpdateList filter={filter} /></div>}
        {view === "tracker" && <Tracker filter={filter} />}
        {view === "news" && <div className="panel"><NewsBoard filter={filter} /></div>}
      </div>
      <Trending />
    </div>
  );
}

/** המעברים שנחקרו, עם מה שהכותרות אומרות עליהם עכשיו. הכי מדוברים קודם. */
function Tracker({ filter }: { filter: Filter }) {
  const items = useLeague((s) => s.news?.items) ?? [];
  const transfers = useLeague((s) => s.news?.transfers);
  const players = useLeague((s) => s.data?.players) ?? {};
  const pool = useLeague((s) => s.pool);
  const now = useLive((d) => d.updatedAt);
  const ctx = useFilterContext();
  const [group, setGroup] = useState<Group>("all");

  const rows = (transfers ?? []).filter((t) => group === "all" || groupOf(t) === group).map((t) => {
    const { id } = t;
    const ownerId = id === null ? null : (players[id] ?? pool?.[id])?.ownerId ?? null;
    return { t, id, ownerId, live: track(t, id, items, Date.parse(now)) };
  })
    .filter((r) => (r.id === null ? filter === "all" || filter === "free" : passes(filter, { id: r.id, ownerId: r.ownerId }, ctx)))
    // קודם שלי, אחר כך מי שכותבים עליו עכשיו, ואז לפי כמה זה קרוב
    .sort((a, b) => Number(passes("mine", { id: 0, ownerId: b.ownerId }, ctx)) - Number(passes("mine", { id: 0, ownerId: a.ownerId }, ctx)) || Number(b.live.hot) - Number(a.live.hot) || byStage(a.t, b.t) || b.live.fresh - a.live.fresh);

  return (
    <>
      <p className="how">השלב, היעד ושחקנים חדשים מתעדכנים לבד לפי הכותרות ו-FPL. בכל כרטיס כתוב מתי ההסבר נבדק. החלון נפתח ב-1.1 ונסגר ב-2.2 ב-01:00. עד חתימה אלה דיווחים, לא עובדות.</p>
      <Segmented<Group> label="סוג המעבר" options={GROUPS} value={group} onChange={setGroup} />
      {!transfers ? <p className="empty">טוען את המעברים.</p> : rows.length ? <ul className="cards">{rows.map((r) => <TransferCard key={r.id ?? r.t.name} t={r.t} id={r.id} live={r.live} />)}</ul> : <p className="empty">אין מעבר שמתאים לסינון.</p>}
    </>
  );
}

function TransferCard({ t, id, live }: { t: LiveTransfer; id: number | null; live: Tracked }) {
  const p = usePlayer(id);
  const local = useLeague((s) => s.photos[fold(t.name)]);
  const openPlayer = useLeague((s) => s.openPlayer);
  const latest = live.headlines[0];
  return (
    <li className="card">
      <header>
        {p ? (
          <strong><button onClick={() => openPlayer(p.id)}><PlayerName id={p.id} name={t.name} /></button></strong>
        ) : (
          <strong className="named">
            <FootballImage kind="player" local={local} alternates={playerPhotos(t.photos)} />
            <bdi>{t.name}</bdi> {t.type && <PosTag type={t.type} />}
          </strong>
        )}
        <span className="stage-tag" data-stage={t.stage}>{STAGE_NAME[t.stage]}</span>
        <Route t={t} />
        {p && <OwnerTag ownerId={p.ownerId} badge />}
      </header>
      {t.auto && t.auto !== "new" && <p className="auto">{autoText(t)}</p>}
      {/* מה שנכתב לפני שהשלב השתנה כבר לא נכון */}
      {t.was === undefined && <p>{t.note}</p>}
      {t.draft && <p className="draft">{t.draft}</p>}
      {latest && (
        <div className="headline">
          <a href={latest.url} target="_blank" rel="noreferrer" dir="ltr" lang="en">{latest.title}</a>
          <small>
            {latest.source}{latest.at && `, ${fmtAgo(latest.at)}`}
            {live.signal && <b data-signal={live.signal}>{SIGNAL_NAME[live.signal]}</b>}
            {live.hot && <b data-signal="hot"><Icon name="fire" filled />{live.fresh} כותרות ב-3 ימים</b>}
          </small>
        </div>
      )}
      {!(t.auto === "new" && latest) && <p className="src">{t.more ? "מקורות: " : "מקור: "}<Sources list={sourcesOf(t)} />{t.noted && t.was === undefined && <>, נבדק {fmtAgo(t.noted)}</>}</p>}
    </li>
  );
}

/** מה השתנה לבד, ולפי מה */
const autoText = (t: LiveTransfer) =>
  t.auto === "fpl" ? "אושר ב-FPL." : t.was ? `השלב עודכן לבד לפי הכותרות. לפני כן: ${STAGE_NAME[t.was]}.` : "היעד עודכן לבד לפי הכותרות.";

/** מאיזו קבוצה לאיזו, עם הסמלים */
function Route({ t }: { t: LiveTransfer }) {
  return (
    <span className="route">
      <TeamName team={t.from} />
      {t.stage !== "stays" && <><i role="img" aria-label="אל"><Icon name="to" /></i>{t.to ? <TeamName team={t.to} /> : <span className="unknown">עוד לא ידוע לאן</span>}</>}
    </span>
  );
}

/** מי חוזר בכותרות ועוד לא ברשימה */
function Trending() {
  const items = useLeague((s) => s.news?.items) ?? [];
  const tracked = useLeague((s) => s.news?.transfers) ?? [];
  const now = useLive((d) => d.updatedAt);
  const list = trending(items, new Set(tracked.flatMap((t) => t.id ?? [])), Date.parse(now)).slice(0, 8);
  return (
    <aside className="panel">
      <h2>עולים בכותרות</h2>
      <p className="empty">שחקנים שהוזכרו לפחות פעמיים ב-3 הימים האחרונים ועוד לא במעקב.</p>
      {list.length ? (
        <ul className="feed">
          {list.map(({ player: p, count, latest }) => (
            <FeedItem key={p.id} player={p} ownerId={p.ownerId} kind={<b>{count} כותרות</b>}>
              <p dir="ltr" lang="en"><a href={latest.url} target="_blank" rel="noreferrer">{latest.title}</a></p>
            </FeedItem>
          ))}
        </ul>
      ) : <p>אין כרגע שם חדש שחוזר בכותרות.</p>}
    </aside>
  );
}

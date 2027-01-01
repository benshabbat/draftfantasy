"use client";

import { useEffect, useState } from "react";
import { POS_OPTIONS } from "@/lib/format";
import { FILTERS, passes, type Filter } from "@/lib/league/ownership";
import { playerPhotos } from "@/lib/player/player-photos";
import { fold } from "@/lib/text";
import { byStage, GROUPS, groupOf, inStage, sourcesOf, STAGE_NAME, stageOptions, track, trending, type Group, type Signal, type StageFilter, type Tracked } from "@/lib/transfers/transfers";
import type { LiveTransfer, Pos } from "@/lib/types";
import { useFilterContext, useFindPlayer, useLeague, useLive, useMyEntryId, usePlayer } from "@/stores/league-provider";
import { useSettings } from "@/stores/settings-store";
import { FeedItem } from "@/components/shared/FeedItem";
import { FootballImage } from "@/components/shared/FootballImage";
import { useHashView } from "@/components/shared/hooks";
import { Icon } from "@/components/shared/icons";
import { NewsPending } from "@/components/shared/MarketPending";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PlayerName } from "@/components/shared/PlayerIcon";
import { PosPicker, PosTag } from "@/components/shared/PosTag";
import { Ago, Byline, FeedKind, Headline, Sources } from "@/components/shared/text";
import { chosen, Filters, Panel, Segmented } from "@/components/shared/ui";
import { NewsBoard } from "./News";
import { Route } from "./Route";
import { SigningList } from "./Signings";
import { UpdateList } from "./Updates";

type View = "signings" | "updates" | "tracker" | "news";
const VIEWS: { id: View; label: string }[] = [{ id: "signings", label: "חתימות" }, { id: "updates", label: "עדכונים" }, { id: "tracker", label: "מעקב מעברים" }, { id: "news", label: "כותרות" }];
const SIGNAL_NAME: Record<NonNullable<Signal>, string> = { closing: "הכותרת מדברת על סגירה", blocked: "הכותרת מדברת על עצירה" };

export function TransfersView() {
  // הקישור ממסך הבית פותח ישר את החתימות
  const [view, setView] = useHashView<View>("updates", "signings");
  const filter = useSettings((s) => s.filter);
  const setFilter = useSettings((s) => s.setFilter);
  const loaded = useSettings((s) => s.loaded);
  const markSeen = useSettings((s) => s.markSeen);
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
        {view === "tracker" ? <Tracker filter={filter} />
          : <div className="panel">{view === "signings" ? <SigningList /> : view === "updates" ? <UpdateList filter={filter} /> : <NewsBoard filter={filter} />}</div>}
      </div>
      <Trending />
    </div>
  );
}

/** המעברים שנחקרו, עם מה שהכותרות אומרות עליהם עכשיו. הכי מדוברים קודם. */
function Tracker({ filter }: { filter: Filter }) {
  const items = useLeague((s) => s.news?.items) ?? [];
  const transfers = useLeague((s) => s.news?.transfers);
  const find = useFindPlayer();
  const me = useMyEntryId();
  const now = useLive((d) => d.updatedAt);
  const ctx = useFilterContext();
  const [group, setGroup] = useState<Group>("all");
  const [pos, setPos] = useState<Pos | 0>(0);
  const [stage, setStage] = useState<StageFilter>("all");

  const rows = (transfers ?? []).filter((t) => group === "all" || groupOf(t) === group).map((t) => {
    const { id } = t;
    const p = id === null ? undefined : find(id);
    return { t, id, ownerId: p?.ownerId ?? null, pos: p?.type ?? t.type, live: track(t, id, items, Date.parse(now)) };
  })
    .filter((r) => (pos === 0 || r.pos === pos) && (r.id === null ? filter === "all" || filter === "free" : passes(filter, { id: r.id, ownerId: r.ownerId }, ctx)))
    // קודם שלי, אחר כך מי שכותבים עליו עכשיו, ואז לפי כמה זה קרוב
    .sort((a, b) => Number(b.ownerId === me) - Number(a.ownerId === me) || Number(b.live.hot) - Number(a.live.hot) || byStage(a.t, b.t) || b.live.fresh - a.live.fresh);
  // הספירה לכל שלב היא אחרי שאר הסינונים
  const stages = stageOptions(rows.map((r) => r.t), stage);
  const list = rows.filter((r) => inStage(r.t.stage, stage));

  return (
    <>
      <Filters picked={[...chosen(GROUPS, group), ...chosen(POS_OPTIONS, pos), ...chosen(stages, stage)]} onClear={() => { setGroup("all"); setPos(0); setStage("all"); }}>
        <div className="toolbar">
          <Segmented<Group> label="סוג המעבר" options={GROUPS} value={group} onChange={setGroup} />
          <PosPicker names={POS_OPTIONS} value={pos} onChange={setPos} />
        </div>
        {transfers && <Segmented<StageFilter> chips label="שלב" options={stages} value={stage} onChange={setStage} />}
      </Filters>
      {!transfers ? <NewsPending loading="טוען את המעברים" failed="המעברים לא נטענו." /> : list.length ? <ul className="cards">{list.map((r) => <TransferCard key={r.id ?? r.t.name} t={r.t} id={r.id} live={r.live} />)}</ul> : <p className="empty">אין מעבר שמתאים לסינון.</p>}
      <p className="how">אושרו: מה ש-FPL או הקבוצה הודיעו עליו. שמועות: כל השאר, גם מה שדווח שסוכם. השלב, היעד ושחקנים חדשים מתעדכנים לבד לפי הכותרות ו-FPL, ובכל כרטיס כתוב מתי ההסבר נבדק. החלון נסגר ב-2.2 ב-01:00.</p>
    </>
  );
}

function TransferCard({ t, id, live }: { t: LiveTransfer; id: number | null; live: Tracked }) {
  const p = usePlayer(id);
  const local = useLeague((s) => s.photos[fold(t.name)]);
  const latest = live.headlines[0];
  return (
    <li className="card">
      <header>
        {p ? (
          <strong><PlayerButton id={p.id}><PlayerName id={p.id} name={t.name} /></PlayerButton></strong>
        ) : (
          <strong className="named">
            <FootballImage kind="player" local={local} alternates={playerPhotos(t.photos)} />
            <bdi>{t.name}</bdi> {t.type && <PosTag type={t.type} />}
          </strong>
        )}
        <span className="tag" data-stage={t.stage}>{STAGE_NAME[t.stage]}</span>
        <Route from={t.from} to={t.stage === "stays" ? undefined : t.to} />
        {p && <OwnerTag ownerId={p.ownerId} badge />}
      </header>
      {t.auto && t.auto !== "new" && <p className="auto">{autoText(t)}</p>}
      {/* מה שנכתב לפני שהשלב השתנה כבר לא נכון */}
      {t.was === undefined && <p>{t.note}</p>}
      {t.draft && <p className="draft">{t.draft}</p>}
      {latest && (
        <div className="headline">
          <Headline item={latest} />
          <small>
            <Byline item={latest} />
            {live.signal && <b data-signal={live.signal}>{SIGNAL_NAME[live.signal]}</b>}
            {live.hot && <b data-signal="hot"><Icon name="fire" filled />{live.fresh} כותרות ב-3 ימים</b>}
          </small>
        </div>
      )}
      {!(t.auto === "new" && latest) && <p className="src">{t.more ? "מקורות: " : "מקור: "}<Sources list={sourcesOf(t)} />{t.noted && t.was === undefined && <>, נבדק <Ago at={t.noted} /></>}</p>}
    </li>
  );
}

/** מה השתנה לבד, ולפי מה */
const autoText = (t: LiveTransfer) =>
  t.auto === "fpl" ? "אושר ב-FPL." : t.was ? `השלב עודכן לבד לפי הכותרות. לפני כן: ${STAGE_NAME[t.was]}.` : "היעד עודכן לבד לפי הכותרות.";

/** מי חוזר בכותרות ועוד לא ברשימה */
function Trending() {
  const items = useLeague((s) => s.news?.items) ?? [];
  const tracked = useLeague((s) => s.news?.transfers) ?? [];
  const now = useLive((d) => d.updatedAt);
  const list = trending(items, new Set(tracked.flatMap((t) => t.id ?? [])), Date.parse(now)).slice(0, 8);
  return (
    <Panel as="aside" title="עולים בכותרות">
      <p className="empty">שחקנים שהוזכרו לפחות פעמיים ב-3 הימים האחרונים ועוד לא במעקב.</p>
      {list.length ? (
        <ul className="feed lined">
          {list.map(({ player: p, count, latest }) => (
            <FeedItem key={p.id} player={p} ownerId={p.ownerId} kind={<FeedKind>{count} כותרות</FeedKind>}>
              <p dir="ltr"><Headline item={latest} /></p>
            </FeedItem>
          ))}
        </ul>
      ) : <p>אין כרגע שם חדש שחוזר בכותרות.</p>}
    </Panel>
  );
}

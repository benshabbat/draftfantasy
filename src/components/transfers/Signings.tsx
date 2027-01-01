"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { count } from "@/lib/format";
import { isPremier } from "@/lib/transfers/headlines";
import { unseen } from "@/lib/transfers/signings";
import { otherMoves, sourcesOf } from "@/lib/transfers/transfers";
import type { LiveTransfer, Pos, Signing } from "@/lib/types";
import { useLeague, usePlayer, usePool } from "@/stores/league-provider";
import { settingsStore, useSettings } from "@/stores/settings-store";
import { TeamName } from "@/components/shared/Crest";
import { Icon } from "@/components/shared/icons";
import { NewsPending } from "@/components/shared/MarketPending";
import { OwnerTag } from "@/components/shared/Owner";
import { PlayerButton } from "@/components/shared/PlayerButton";
import { PosTag } from "@/components/shared/PosTag";
import { Ext, FeedKind, Sources } from "@/components/shared/text";
import { Route } from "./Route";

/** במסך הבית: מי חתם ועוד לא ראיתי. נעלם אחרי שנכנסים לרשימה. */
export function NewSignings() {
  const list = useLeague((s) => s.news?.signings);
  const seen = useSettings((s) => s.signingsSeen);
  const loaded = useSettings((s) => s.loaded);
  const fresh = loaded && list ? unseen(list, seen) : [];
  if (!fresh.length) return null;
  return (
    <section className="next-step" aria-label="חתימות חדשות" aria-live="polite">
      <div>
        <h2>{count(fresh.length, "חתימה חדשה", "חתימות חדשות")}</h2>
        <ul className="signed-names">{fresh.slice(0, 3).map((s) => <li key={s.key}><bdi>{s.name}</bdi> <TeamName team={s.to} />{!s.official && <small>לפי הכותרות</small>}</li>)}</ul>
        {fresh.length > 3 && <p>ועוד {fresh.length - 3}</p>}
      </div>
      <Link className="solid" href={{ pathname: "/transfers", hash: "signings" }}>לכל החתימות</Link>
    </section>
  );
}

/** כל מי שחתם בליגה בינואר, ומתחת המעברים האחרים שאושרו במעקב */
export function SigningList() {
  const list = useLeague((s) => s.news?.signings);
  const transfers = useLeague((s) => s.news?.transfers);
  const loaded = useSettings((s) => s.loaded);
  // מה שהיה חדש כשנכנסתי נשאר מסומן עד שיוצאים
  const [before, setBefore] = useState<string[] | null>(null);
  useEffect(() => {
    if (!loaded || !list) return;
    const { signingsSeen, markSignings } = settingsStore.getState();
    setBefore((b) => b ?? signingsSeen);
    markSignings(list.map((s) => s.key));
  }, [loaded, list]);

  // מי שעבר ולא שייך לאף אחד עוד לא נטען
  usePool(useLeague((s) => !!list?.some((x) => x.id !== null && !s.data?.players[x.id])));

  if (!list) return <NewsPending loading="טוען את החתימות" failed="החתימות לא נטענו." />;
  const sure = list.filter((s) => !s.unsure); const rest = list.filter((s) => s.unsure);
  const others = otherMoves(transfers ?? [], list);
  const row = (s: Signing) => <Row key={s.key} s={s} fresh={before !== null && !before.includes(s.key)} />;
  return (
    <div className="parts">
      <p className="how">כל מי שחתם בקבוצה מהליגה בינואר, גם מי שלא היה במעקב. &quot;לפי הכותרות&quot;: דווח שנסגר או שהוא כבר בבדיקות, ו-FPL עוד לא עדכן.</p>
      {sure.length ? <ul className="feed signings lined">{sure.map(row)}</ul> : <p className="empty">עוד אף קבוצה מהליגה לא החתימה שחקן בינואר. כל חתימה תופיע כאן לבד.</p>}
      {rest.length > 0 && <details><summary>נוספו ל-FPL בלי דיווח, כנראה מהנוער ({rest.length})</summary><ul className="feed signings lined">{rest.map(row)}</ul></details>}
      {others.length > 0 && <><h3>מעברים אחרים שאושרו ({others.length})</h3><ul className="feed signings lined">{others.map((t) => <Other key={t.name} t={t} />)}</ul></>}
    </div>
  );
}

/** שורה אחת: מי, מאיפה לאן, ומה מצב המעבר */
function Move({ id, name, type, from, to, kind, fresh, children }: { id: number | null; name: string; type: Pos | null | undefined; from: string | null; to: string | null; kind: ReactNode; fresh?: boolean; children: ReactNode }) {
  return (
    <li data-new={fresh || undefined}>
      <div>
        <strong>{id !== null ? <PlayerButton id={id} className="link"><bdi>{name}</bdi></PlayerButton> : <bdi>{name}</bdi>} {type && <PosTag type={type} id={id ?? undefined} />}</strong>
        <Route from={from} to={to} />
        {kind}
      </div>
      <p>{children}</p>
    </li>
  );
}

/** מי שעזב את הליגה, או הגיע ו-FPL עוד לא הוסיף. המועד לא מוצג, כי ידוע רק מתי זה נבדק. */
function Other({ t }: { t: LiveTransfer }) {
  const p = usePlayer(t.id);
  const here = t.to !== null && isPremier(t.to);
  return (
    <Move id={p ? t.id : null} name={t.name} type={p?.type ?? t.type} from={t.from} to={t.to} kind={<FeedKind kind={here ? "back" : "left"}>{here ? "הגיע" : "עזב"}</FeedKind>}>
      {t.auto === "fpl" ? "אושר ב-FPL." : t.note} <span><Sources list={sourcesOf(t)} /></span>
    </Move>
  );
}

function Row({ s, fresh }: { s: Signing; fresh: boolean }) {
  const p = usePlayer(s.id);
  return (
    <Move id={s.id} name={s.name} type={s.type} from={s.from} to={s.to} fresh={fresh} kind={<FeedKind kind={s.official ? "back" : "doubt"} fresh={fresh} at={s.at}>{s.official ? "ב-FPL" : "לפי הכותרות"}</FeedKind>}>
      {p && s.official ? <OwnerTag ownerId={p.ownerId} locked={p.locked} badge /> : !s.official && s.id === null && "עוד לא ב-FPL, אז אי אפשר לבקש אותו עדיין."}{s.source && <> <Ext href={s.source.url}><Icon name="news" /><bdi>{s.source.title ?? s.source.name}</bdi></Ext></>}
    </Move>
  );
}

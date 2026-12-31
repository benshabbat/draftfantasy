/** חלקי טקסט שחוזרים בכל האתר: עובדה עם כותרת, מועד, דקה, קישור ומקור. */
import { Fragment, type ComponentProps, type ReactNode } from "react";
import { fmtAgo, fmtWhen, signed } from "@/lib/format";
import type { NewsItem, Source } from "@/lib/types";
import { Icon } from "./icons";

/** כותרת קטנה והערך שלה, בתוך dl */
export const Fact = ({ label, children, ...value }: Omit<ComponentProps<"dd">, "label"> & { label: ReactNode }) => <div><dt>{label}</dt><dd {...value}>{children}</dd></div>;
/** מועד, אם הוא ידוע */
export const When = ({ label, at }: { label: ReactNode; at: string | null }) => at && <Fact label={label}>{fmtWhen(at)}</Fact>;

/** שורות של טקסט ונקודות, עם סימן */
export function Lines({ items, label }: { items: { key: string; text: ReactNode; points: number }[]; label: string }) {
  if (!items.length) return null;
  return <dl className="lines lined" aria-label={label}>{items.map((x) => <Fact key={x.key} label={x.text} dir="ltr" data-down={x.points < 0 || undefined}>{signed(x.points)}</Fact>)}</dl>;
}

/** מועד שכדאי לא לפספס */
export const Notice = ({ children }: { children: ReactNode }) => <p className="notice"><Icon name="clock" />{children}</p>;

/** דקת משחק */
export const Min = ({ n }: { n: number | string }) => <bdi>{n}′</bdi>;

export const Joined = ({ list, sep = ", " }: { list: ReactNode[]; sep?: string }) => list.map((x, i) => <Fragment key={i}>{i > 0 && sep}{x}</Fragment>);

/** קישור לאתר אחר */
export const Ext = (props: ComponentProps<"a">) => <a target="_blank" rel="noreferrer" {...props} />;
export const Sources = ({ list }: { list: Source[] }) => <Joined list={list.map((s) => <Ext key={s.url} href={s.url}><bdi>{s.name}</bdi></Ext>)} />;

/** כותרת באנגלית שמובילה לכתבה, ומתחתיה מאיפה היא וממתי */
export const Headline = ({ item }: { item: Pick<NewsItem, "url" | "title"> }) => <Ext href={item.url} dir="ltr" lang="en">{item.title}</Ext>;
export const Byline = ({ item }: { item: Pick<NewsItem, "source" | "at"> }) => <>{item.source}{item.at && <>, <Ago at={item.at} /></>}</>;
export const Ago = ({ at }: { at: string }) => <time dateTime={at}>{fmtAgo(at)}</time>;

/** מה קרה לשחקן ומתי, בקצה של שורה ברשימת עדכונים. kind קובע את הצבע. */
export const FeedKind = ({ kind, fresh, at, children }: { kind?: string; fresh?: boolean; at?: string | null; children: ReactNode }) => (
  <span className="feed-kind"><b className="tag" data-kind={kind}>{children}</b>{at !== undefined && <small>{fresh && <em>חדש</em>} {at && <Ago at={at} />}</small>}</span>
);

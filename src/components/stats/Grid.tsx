"use client";

import { useState, type ReactNode } from "react";
import type { Column } from "@/lib/league/season-stats";
import { Icon } from "@/components/shared/icons";

interface Sort<T> { by: Column<T>; up: boolean; pick: (id: string) => void }

/** לפי איזו עמודה ממיינים. לחיצה נוספת הופכת את הסדר. עמודה שכבר לא מוצגת חוזרת לראשונה. */
export function useSort<T>(columns: Column<T>[]): Sort<T> {
  const [sort, setSort] = useState({ id: columns[0]!.id, up: false });
  const by = columns.find((c) => c.id === sort.id) ?? columns[0]!;
  const up = by.id === sort.id && sort.up;
  return { by, up, pick: (id) => setSort({ id, up: id === by.id ? !up : !!columns.find((c) => c.id === id)?.low }) };
}

/** טבלה שממוינת בלחיצה על הכותרת. העמודה שממוינת מופיעה ראשונה, כדי שתיראה גם במסך צר. */
export function Grid<T>({ caption, name, columns, sort: { by, up, pick }, rows, keyOf, title, show, mine }: {
  caption: string; name: string; columns: Column<T>[]; sort: Sort<T>;
  rows: T[]; keyOf: (r: T) => number; title: (r: T) => ReactNode; show: (r: T, c: Column<T>) => string; mine: (r: T) => boolean;
}) {
  const order = [by, ...columns.filter((c) => c !== by)];
  return (
    <div className="panel grid-wrap" tabIndex={0} role="region" aria-label={caption}>
      <table className="grid">
        <caption className="sr">{caption}</caption>
        <thead><tr>
          <th scope="col">{name}</th>
          {order.map((c) => (
            <th key={c.id} scope="col" aria-sort={c === by ? (up ? "ascending" : "descending") : undefined}>
              <button title={c.title} onClick={() => pick(c.id)}>{c.label}{c === by && <Icon name={up ? "up" : "down"} />}</button>
            </th>
          ))}
        </tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={keyOf(r)} data-me={mine(r) || undefined}>
              <th scope="row"><small className="num">{i + 1}</small>{title(r)}</th>
              {order.map((c) => <td key={c.id} data-on={c === by || undefined}><bdi dir="ltr">{show(r, c)}</bdi></td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

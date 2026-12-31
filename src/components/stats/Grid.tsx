"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/shared/icons";

export interface Head { id: string; label: string; title: string }

/** טבלה שממוינת בלחיצה על הכותרת. העמודה שממוינת מופיעה ראשונה, כדי שתיראה גם במסך צר. */
export function Grid<T>({ caption, name, heads, sort, onSort, rows, keyOf, title, cell, mine }: {
  caption: string; name: string; heads: Head[]; sort: { id: string; up: boolean }; onSort: (id: string) => void;
  rows: T[]; keyOf: (r: T) => number; title: (r: T) => ReactNode; cell: (r: T, id: string) => ReactNode; mine: (r: T) => boolean;
}) {
  const order = [...heads].sort((a, b) => Number(b.id === sort.id) - Number(a.id === sort.id));
  return (
    <div className="panel grid-wrap" tabIndex={0} role="region" aria-label={caption}>
      <table className="grid">
        <caption className="sr">{caption}</caption>
        <thead><tr>
          <th scope="col">{name}</th>
          {order.map((h) => (
            <th key={h.id} scope="col" aria-sort={h.id === sort.id ? (sort.up ? "ascending" : "descending") : undefined}>
              <button title={h.title} onClick={() => onSort(h.id)}>{h.label}{h.id === sort.id && <Icon name={sort.up ? "up" : "down"} />}</button>
            </th>
          ))}
        </tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={keyOf(r)} data-me={mine(r) || undefined}>
              <th scope="row"><small className="num">{i + 1}</small>{title(r)}</th>
              {order.map((h) => <td key={h.id} data-on={h.id === sort.id || undefined}>{cell(r, h.id)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

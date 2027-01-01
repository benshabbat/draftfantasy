"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";

export interface Tab { id: string; label: string; content: ReactNode }

/** first: הלשונית שפתוחה בהתחלה, כשזו לא הראשונה */
export function Tabs({ tabs, label, first = tabs[0]!.id }: { tabs: Tab[]; label: string; first?: string }) {
  const [active, setActive] = useState(first);
  const uid = useId();
  const current = tabs.find((t) => t.id === active) ?? tabs[0]!;

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    // בעברית החץ שמאלה הוא קדימה
    const step = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = tabs[(tabs.indexOf(current) + step + tabs.length) % tabs.length]!;
    setActive(next.id);
    document.getElementById(`${uid}-${next.id}`)?.focus();
  };

  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} onKeyDown={onKey}>
        {tabs.map((t) => (
          <button key={t.id} id={`${uid}-${t.id}`} role="tab" aria-selected={t === current} aria-controls={`${uid}-panel`} tabIndex={t === current ? 0 : -1} onClick={() => setActive(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div key={current.id} role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${current.id}`} className="tab-body">{current.content}</div>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { matchRank, searchPlayers } from "@/lib/text";
import { useLeague } from "@/stores/league-provider";
import { ManagerBadge, TeamName } from "./Crest";
import { Icon } from "./icons";
import { PlayerIcon } from "./PlayerIcon";
import { PosTag } from "./PosTag";

export function Search() {
  const open = useLeague((s) => s.searchOpen);
  const openSearch = useLeague((s) => s.openSearch);
  const close = useLeague((s) => s.closeSearch);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      // code ולא key, כדי שיעבוד גם כשהמקלדת בעברית
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") { e.preventDefault(); openSearch(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openSearch]);

  useEffect(() => {
    const d = ref.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} className="search" onClose={close} onClick={(e) => e.target === e.currentTarget && close()} aria-label="חיפוש שחקן">
      {open && <Palette />}
    </dialog>
  );
}

function Palette() {
  // לא useDeferredValue: עדכון דחוי מפעיל ViewTransition, והדפדפן מקפיא את הדף ובולע הקלדות
  const [query, setQ] = useState("");
  const [at, setAt] = useState(0);
  const pool = useLeague((s) => s.pool);
  const poolError = useLeague((s) => s.poolError);
  const data = useLeague((s) => s.data);
  const openPlayer = useLeague((s) => s.openPlayer);
  const selectDuel = useLeague((s) => s.selectDuel);
  const close = useLeague((s) => s.closeSearch);
  const router = useRouter();

  const managers = data?.managers ?? {};
  const all = Object.values({ ...pool, ...data?.players });
  const people = Object.entries(managers)
    .filter(([, m]) => !m.isMe && matchRank({ name: m.manager.split(" ")[0]!, fullName: m.manager }, query) !== null)
    .map(([id, m]) => ({ entryId: Number(id), ...m }));
  const players = searchPlayers(all, query);

  const goManager = (entryId: number) => {
    const duel = data?.duels.find((d) => d.a.entryId === entryId || d.b.entryId === entryId);
    if (duel) selectDuel(duel.id);
    close();
    router.push("/rivals");
  };
  const actions = [...people.map((m) => () => goManager(m.entryId)), ...players.map((p) => () => openPlayer(p.id))];
  const active = Math.min(at, actions.length - 1);

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (actions.length) setAt((active + (e.key === "ArrowDown" ? 1 : -1) + actions.length) % actions.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      actions[active]?.();
    }
  };

  return (
    <div>
      <label>
        <Icon name="search" />
        <input autoFocus type="text" dir="auto" value={query} onKeyDown={onKey} placeholder="שם של שחקן או מנג'ר, בעברית או באנגלית"
          onChange={(e) => { setQ(e.target.value); setAt(0); }}
          role="combobox" aria-expanded={actions.length > 0} aria-controls="search-results" aria-activedescendant={actions.length ? `hit-${active}` : undefined} aria-label="חיפוש" />
        <button className="icon-btn" onClick={close} aria-label="סגירה"><Icon name="close" /></button>
      </label>
      <ul id="search-results" role="listbox" aria-label="תוצאות">
        {people.map((m, i) => (
          <li key={m.entryId} id={`hit-${i}`} role="option" aria-selected={i === active} onClick={() => goManager(m.entryId)} onPointerMove={() => setAt(i)}>
            <ManagerBadge entryId={m.entryId} /><strong><bdi>{m.manager}</bdi></strong><small><bdi>{m.team}</bdi></small><span>לסגל</span>
          </li>
        ))}
        {players.map((p, k) => {
          const i = people.length + k;
          const o = p.ownerId ? managers[p.ownerId] : null;
          return (
            <li key={p.id} id={`hit-${i}`} role="option" aria-selected={i === active} onClick={() => openPlayer(p.id)} onPointerMove={() => setAt(i)}>
              <PlayerIcon player={p} /><strong><bdi>{p.name}</bdi> <PosTag type={p.type} /></strong><small><TeamName team={p.team} />, {p.total} נק&apos; העונה</small>
              <span data-tone={o ? (o.isMe ? "mine" : "league") : "free"}>{o ? (o.isMe ? "שלי" : <bdi>{o.manager}</bdi>) : p.locked ? "פנוי, נעול" : "פנוי"}</span>
            </li>
          );
        })}
      </ul>
      {!actions.length && (
        <p className="empty">{query.trim() ? (pool ? "לא מצאתי שם כזה. אפשר לנסות באנגלית." : poolError ? "רשימת כל השחקנים לא נטענה. מוצגים רק שחקני הליגה." : "טוען שחקנים") : "למשל: מרמוש, Tielemans, או שם של יריב."}</p>
      )}
    </div>
  );
}

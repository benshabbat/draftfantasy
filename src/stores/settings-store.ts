import { useStore } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import type { Filter } from "@/lib/league/ownership";
import { DEFAULT_THEME, type ThemeId } from "@/lib/themes";

/** ביקור חוזר תוך הזמן הזה נחשב אותו ביקור, כדי שהסימון "חדש" לא ייעלם מרענון */
const VISIT_MS = 10 * 60_000;

interface Settings {
  /** שחקנים שסימנתי למעקב */
  watch: number[];
  /** שחקנים שלי שלא להציע להחליף */
  keep: number[];
  notify: boolean;
  /** סינון עמוד המעברים */
  filter: Filter;
  /** מתי ראיתי את העדכונים לאחרונה, והביקור שלפניו. מה שחדש ממנו מסומן. */
  seenAt: string | null;
  newSince: string | null;
  /** החילוף האחרון שראיתי, לפי המספר שלו, ומה היה האחרון לפני הביקור הזה. מה שאחריו מסומן כחדש. */
  movesSeen: number | null;
  movesBefore: number | null;
  movesAt: number;
  /** חתימות ינואר שכבר ראיתי, ומה שכבר נשלחה עליו התראה */
  signingsSeen: string[];
  signingsTold: string[];
  theme: ThemeId;
  /** ההעדפות כבר נקראו מהדפדפן */
  loaded: boolean;
  setTheme: (t: ThemeId) => void;
  toggleWatch: (id: number) => void;
  toggleKeep: (id: number) => void;
  setNotify: (on: boolean) => void;
  setFilter: (f: Filter) => void;
  markSeen: () => void;
  markMoves: (last: number) => void;
  markSignings: (keys: string[]) => void;
}

const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

/** העדפות שנשמרות בדפדפן. נטענות רק אחרי ה-hydration (ראו LeagueEffects), כדי שהשרת והדפדפן יציירו אותו דבר. */
export const settingsStore = createStore<Settings>()(
  persist(
    (set) => ({
      watch: [],
      keep: [78], // Kroupi: נשאר, גם כשהמספרים אומרים אחרת
      notify: false,
      filter: "all",
      seenAt: null,
      newSince: null,
      movesSeen: null,
      movesBefore: null,
      movesAt: 0,
      signingsSeen: [],
      signingsTold: [],
      theme: DEFAULT_THEME,
      loaded: false,
      setTheme: (theme) => set({ theme }),
      toggleWatch: (id) => set((s) => ({ watch: toggle(s.watch, id) })),
      toggleKeep: (id) => set((s) => ({ keep: toggle(s.keep, id) })),
      setNotify: (notify) => set({ notify }),
      setFilter: (filter) => set({ filter }),
      markSeen: () => set((s) => {
        const now = Date.now();
        const sameVisit = s.seenAt !== null && now - Date.parse(s.seenAt) < VISIT_MS;
        return { seenAt: new Date(now).toISOString(), newSince: sameVisit ? s.newSince : s.seenAt };
      }),
      markSignings: (keys) => set((s) => (keys.every((k) => s.signingsSeen.includes(k)) ? s : { signingsSeen: [...new Set([...s.signingsSeen, ...keys])].slice(-400) })),
      markMoves: (last) => set((s) => {
        const now = Date.now();
        return { movesAt: now, movesSeen: last, movesBefore: now - s.movesAt < VISIT_MS ? s.movesBefore : s.movesSeen };
      }),
    }),
    {
      name: "draftfantasy",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: ({ watch, keep, notify, filter, seenAt, newSince, movesSeen, movesBefore, movesAt, signingsSeen, signingsTold, theme }) =>
        ({ watch, keep, notify, filter, seenAt, newSince, movesSeen, movesBefore, movesAt, signingsSeen, signingsTold, theme }),
      onRehydrateStorage: () => () => settingsStore.setState({ loaded: true }),
    },
  ),
);

export const useSettings = <T,>(selector: (s: Settings) => T) => useStore(settingsStore, selector);
/** האם השחקן במעקב, ואיך להחליף */
export function useWatch(id: number): [on: boolean, toggle: () => void] {
  const toggleWatch = useSettings((s) => s.toggleWatch);
  return [useSettings((s) => s.watch.includes(id)), () => toggleWatch(id)];
}

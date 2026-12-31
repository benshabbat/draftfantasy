import { useStore } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import type { Filter } from "@/lib/league/ownership";
import { DEFAULT_THEME, type ThemeId } from "@/lib/themes";
import { MINUTE } from "@/lib/time";

/** מה שנשמר בדפדפן */
interface Saved {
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
}

const FIRST_VISIT: Saved = {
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
};

interface Settings extends Saved {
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
  markTold: (keys: string[]) => void;
}

const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
/** המפתחות של חתימות, בלי שהרשימה תגדל לנצח */
const addKeys = (list: string[], keys: string[]) => [...new Set([...list, ...keys])].slice(-400);
/** ביקור חוזר תוך הזמן הזה נחשב אותו ביקור, כדי שהסימון "חדש" לא ייעלם מרענון */
const sameVisit = (at: number) => Date.now() - at < 10 * MINUTE;

/** העדפות שנשמרות בדפדפן. נטענות רק אחרי ה-hydration (ראו LeagueEffects), כדי שהשרת והדפדפן יציירו אותו דבר. */
export const settingsStore = createStore<Settings>()(
  persist(
    (set) => ({
      ...FIRST_VISIT,
      loaded: false,
      setTheme: (theme) => set({ theme }),
      toggleWatch: (id) => set((s) => ({ watch: toggle(s.watch, id) })),
      toggleKeep: (id) => set((s) => ({ keep: toggle(s.keep, id) })),
      setNotify: (notify) => set({ notify }),
      setFilter: (filter) => set({ filter }),
      markSeen: () => set((s) => ({ seenAt: new Date().toISOString(), newSince: s.seenAt && sameVisit(Date.parse(s.seenAt)) ? s.newSince : s.seenAt })),
      markMoves: (last) => set((s) => ({ movesAt: Date.now(), movesSeen: last, movesBefore: sameVisit(s.movesAt) ? s.movesBefore : s.movesSeen })),
      markSignings: (keys) => set((s) => ({ signingsSeen: addKeys(s.signingsSeen, keys) })),
      markTold: (keys) => set((s) => ({ signingsTold: addKeys(s.signingsTold, keys) })),
    }),
    {
      name: "draftfantasy",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => Object.fromEntries(Object.keys(FIRST_VISIT).map((k) => [k, s[k as keyof Saved]])) as unknown as Saved,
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

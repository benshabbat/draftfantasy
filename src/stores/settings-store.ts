import { useStore } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

export type NewsFilter = "all" | "mine" | "league" | "free" | "watch";

interface Settings {
  /** שחקנים שסימנתי למעקב */
  watch: number[];
  notify: boolean;
  newsFilter: NewsFilter;
  toggleWatch: (id: number) => void;
  setNotify: (on: boolean) => void;
  setNewsFilter: (f: NewsFilter) => void;
}

/** העדפות שנשמרות בדפדפן. נטענות רק אחרי ה-hydration (ראו LeagueEffects), כדי שהשרת והדפדפן יציירו אותו דבר. */
export const settingsStore = createStore<Settings>()(
  persist(
    (set) => ({
      watch: [],
      notify: false,
      newsFilter: "all",
      toggleWatch: (id) => set((s) => ({ watch: s.watch.includes(id) ? s.watch.filter((x) => x !== id) : [...s.watch, id] })),
      setNotify: (notify) => set({ notify }),
      setNewsFilter: (newsFilter) => set({ newsFilter }),
    }),
    {
      name: "draftfantasy",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: ({ watch, notify, newsFilter }) => ({ watch, notify, newsFilter }),
    },
  ),
);

export const useSettings = <T,>(selector: (s: Settings) => T) => useStore(settingsStore, selector);

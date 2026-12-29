import { useStore } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { DEFAULT_THEME, type ThemeId } from "@/lib/themes";

export type NewsFilter = "all" | "mine" | "league" | "free" | "watch";

interface Settings {
  /** שחקנים שסימנתי למעקב */
  watch: number[];
  /** שחקנים שלי שלא להציע להחליף */
  keep: number[];
  notify: boolean;
  newsFilter: NewsFilter;
  theme: ThemeId;
  /** ההעדפות כבר נקראו מהדפדפן */
  loaded: boolean;
  setTheme: (t: ThemeId) => void;
  toggleWatch: (id: number) => void;
  toggleKeep: (id: number) => void;
  setNotify: (on: boolean) => void;
  setNewsFilter: (f: NewsFilter) => void;
}

const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

/** העדפות שנשמרות בדפדפן. נטענות רק אחרי ה-hydration (ראו LeagueEffects), כדי שהשרת והדפדפן יציירו אותו דבר. */
export const settingsStore = createStore<Settings>()(
  persist(
    (set) => ({
      watch: [],
      keep: [78], // Kroupi: נשאר, גם כשהמספרים אומרים אחרת
      notify: false,
      newsFilter: "all",
      theme: DEFAULT_THEME,
      loaded: false,
      setTheme: (theme) => set({ theme }),
      toggleWatch: (id) => set((s) => ({ watch: toggle(s.watch, id) })),
      toggleKeep: (id) => set((s) => ({ keep: toggle(s.keep, id) })),
      setNotify: (notify) => set({ notify }),
      setNewsFilter: (newsFilter) => set({ newsFilter }),
    }),
    {
      name: "draftfantasy",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: ({ watch, keep, notify, newsFilter, theme }) => ({ watch, keep, notify, newsFilter, theme }),
      onRehydrateStorage: () => () => settingsStore.setState({ loaded: true }),
    },
  ),
);

export const useSettings = <T,>(selector: (s: Settings) => T) => useStore(settingsStore, selector);

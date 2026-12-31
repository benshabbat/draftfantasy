"use client";

import { useEffect } from "react";
import { THEMES } from "@/lib/themes";
import { useSettings } from "@/stores/settings-store";
import { Icon } from "@/components/shared/icons";

export function ThemePicker() {
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const loaded = useSettings((s) => s.loaded);

  useEffect(() => {
    if (loaded) document.documentElement.dataset.theme = theme;
  }, [theme, loaded]);

  return (
    <>
      <button className="icon-btn" popoverTarget="themes" aria-label="צבעי האתר" title="צבעי האתר"><Icon name="palette" /></button>
      <div id="themes" popover="auto" className="themes" role="group" aria-label="צבעי האתר">
        {THEMES.map((t) => (
          <button key={t.id} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
            <span aria-hidden>{t.swatch.map((c) => <i key={c} style={{ background: c }} />)}</span>{t.name}
          </button>
        ))}
      </div>
    </>
  );
}

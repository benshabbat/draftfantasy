"use client";

import { FixtureList } from "@/components/Fixtures";
import { Screen } from "@/components/Screen";

export default function Matches() {
  return (
    <Screen>
      {(s) => (
        <div className="page">
          <h1>משחקי מחזור {s.gw}</h1>
          <p className="legend"><i data-tone="mine" /> שלי <i data-tone="rival" /> של היריב שלי <i data-tone="league" /> של שאר הליגה</p>
          <FixtureList state={s} />
        </div>
      )}
    </Screen>
  );
}

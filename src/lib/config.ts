/** הגדרות הליגה. אפשר לשנות כאן או דרך משתני סביבה (ראו ‎.env.example). */
export const LEAGUE_ID = Number(process.env.FPL_LEAGUE_ID ?? 179546);
export const ENTRY_ID = Number(process.env.FPL_ENTRY_ID ?? 716077);
export const DEMO = process.env.DEMO === "1";

export const FPL_API = "https://draft.premierleague.com/api";
/** המקור שכתוב ליד מה ש-FPL עצמו מפרסם */
export const FPL_SOURCE = { name: "FPL", url: "https://draft.premierleague.com/" };

/** ה-FPL הרגיל. רק משם מגיעה רשימת הבועטים. */
export const FPL_CLASSIC = "https://fantasy.premierleague.com/api/bootstrap-static/";

/** מי צפוי לפתוח במחזור הקרוב. מתעדכן בענף נפרד, בלי לפרוס את האתר מחדש. */
export const TEAM_NEWS_FEED = "https://raw.githubusercontent.com/benshabbat/draftfantasy/team-news/team-news.json";

/** משם מגיעים הדקה, התיאור והחילופים. FPL לא מפרסם אותם. */
export const ESPN = "https://site.api.espn.com/apis";
export const ESPN_API = `${ESPN}/site/v2/sports/soccer/eng.1`;

export interface NewsSource {
  id: string;
  name: string;
  url: string;
  /** true = כל הפריטים הם על מעברים, אחרת מסננים לפי מילות מפתח */
  transfersOnly: boolean;
  /** התשובה היא JSON של ESPN ולא RSS, והשחקנים מתויגים בה */
  espn?: true;
}

export const NEWS_SOURCES: NewsSource[] = [
  { id: "sky", name: "Sky Sports", url: "https://www.skysports.com/rss/12691", transfersOnly: true },
  { id: "espn", name: "ESPN", url: `${ESPN_API}/news?limit=50`, transfersOnly: false, espn: true },
  { id: "f365", name: "Football365", url: "https://www.football365.com/feed", transfersOnly: false },
  { id: "teamtalk", name: "TEAMtalk", url: "https://www.teamtalk.com/feed", transfersOnly: false },
  { id: "ffs", name: "Fantasy Football Scout", url: "https://www.fantasyfootballscout.co.uk/feed/", transfersOnly: false },
  { id: "caughtoffside", name: "CaughtOffside", url: "https://www.caughtoffside.com/feed/", transfersOnly: false },
];

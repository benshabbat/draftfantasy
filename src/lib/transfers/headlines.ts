import { fold } from "@/lib/text";
import type { NewsItem, Stage } from "@/lib/types";

/* קריאת כותרת באנגלית: אילו קבוצות מוזכרות, באיזה שלב המעבר, ואילו שמות של אנשים מופיעים בה. */

/** איך קוראים לקבוצות בכותרות. השם משמאל זהה לשם ברשימת המעברים. */
const ALIASES: Record<string, string> = {
  ARS: "arsenal", AVL: "aston villa|villa", BOU: "bournemouth", BRE: "brentford", BHA: "brighton", CHE: "chelsea", COV: "coventry", CRY: "crystal palace|palace",
  EVE: "everton", FUL: "fulham", HUL: "hull city|hull", IPS: "ipswich", LEE: "leeds united|leeds", LIV: "liverpool", MCI: "manchester city|man city",
  MUN: "manchester united|manchester utd|man united|man utd", NEW: "newcastle united|newcastle", NFO: "nottingham forest|nottm forest|forest", TOT: "tottenham hotspur|tottenham|spurs", SUN: "sunderland",
  "Saint-Étienne": "saint-etienne|st etienne", Espanyol: "espanyol", Monaco: "monaco", Frankfurt: "eintracht frankfurt|frankfurt", Ajax: "ajax", Inter: "inter milan|inter(?! miami)", Juventus: "juventus|juve",
  "Real Madrid": "real madrid", Milan: "ac milan|milan", "RB Leipzig": "rb leipzig|leipzig", Leverkusen: "bayer leverkusen|leverkusen", "Al-Ahli": "al[- ]ahli", "Al-Nassr": "al[- ]nassr", Trabzonspor: "trabzonspor",
  "Atlético Madrid": "atletico madrid|atletico", Roma: "as roma|roma", Augsburg: "augsburg", Sporting: "sporting (?:cp|lisbon)|sporting(?! (?:director|chief))", PSG: "paris saint-germain|psg", Freiburg: "sc freiburg|freiburg",
  Stuttgart: "vfb stuttgart|stuttgart", Bayern: "bayern munich|bayern", Barcelona: "barcelona|barca", "Dinamo Zagreb": "dinamo zagreb", Galatasaray: "galatasaray", "Fenerbahçe": "fenerbahce", Feyenoord: "feyenoord", Porto: "fc porto|porto",
};
const CLUBS = Object.entries(ALIASES).map(([team, names]) => ({ team, re: new RegExp(`(?<![\\p{L}\\p{N}])(?:${names})(?![\\p{L}\\p{N}])`, "gu") }));
export const isPremier = (team: string) => /^[A-Z]{3}$/.test(team) && team !== "PSG";

/** הקבוצות בכותרת לפי הסדר. direct: כתוב במפורש שזה היעד, כמו "to Chelsea" */
export function clubsIn(title: string): { team: string; direct: boolean }[] {
  let text = fold(title);
  const found: { team: string; at: number; direct: boolean }[] = [];
  // Inter Milan לפני Milan, ומוחקים מה שכבר נמצא
  for (const { team, re } of [...CLUBS].sort((a, b) => Number(b.team === "Inter") - Number(a.team === "Inter"))) {
    text = text.replace(re, (hit, at: number) => {
      found.push({ team, at, direct: /\b(?:to|joins?|joining|signs? for|move to)\s+$/.test(text.slice(0, at)) });
      return " ".repeat(hit.length);
    });
  }
  return found.sort((a, b) => a.at - b.at).map(({ team, direct }) => ({ team, direct }));
}

/** לפני הפועל: "to complete", "could join". זה עוד לא קרה. */
const HAPPENED = String.raw`(?<!\b(?:to|could|should|would|will|may|might|can|must|not|if|of|before|after|or) )`;
const AGREED = new RegExp(String.raw`\b(?:here we go|medical|completes? (?:move|signing|transfer|deal)|${HAPPENED}completes? (?:\S+ ){1,4}(?:move|switch|signing|transfer|deal)|completed|confirm(?:s|ed) (?:signing|deal|transfer)|officially|signs for|deal (?:done|agreed)|agree(?:s|d)? (?:a )?(?:deal|fee)|fully agreed|unveil(?:s|ed)?)\b`);

const STAGES: [Stage, RegExp][] = [
  ["stays", /\b(?:new (?:\S+ )?(?:contract|deal)|contract extension|extends? (?:his )?contract|to stay|stays|staying|will stay|not leaving|going nowhere|won.?t leave|commits? (?:his )?future)\b/],
  ["unlikely", /\b(?:rul(?:e|ed|es|ing) out|reject(?:s|ed)?|snub(?:s|bed)?|not for sale|won.?t (?:sell|join|sign)|turn(?:s|ed) down|blocked|collaps(?:e|es|ed)|off the table|not on the table|no deal|pull(?:s|ed)? out|wait until (?:the )?summer)\b/],
  ["agreed", AGREED],
  ["for_sale", /\b(?:for sale|transfer[- ]list(?:ed)?|open to offers|price tag|asking price|willing to sell|ready to sell|surplus|demand(?:s|ing)? [£€])/],
  ["wants_out", /\b(?:wants? (?:out|to leave|to go|away)|push(?:es|ing)? (?:for|to leave)|considering (?:his )?(?:\S+ ){0,3}future|asks? to leave|unhappy)\b/],
  ["talks", /\b(?:talks|negotiat\w*|bids?|offer(?:s|ed)?|advanced|close to|closing in|set to (?:join|sign)|personal terms)\b/],
  ["interest", /\b(?:eye(?:s|d|ing)?|target(?:s|ed|ing)?|wants?|interest(?:ed)?|monitor\w*|keen|link(?:s|ed)?|race|enquir\w*|contact(?:s|ed)?|shortlist\w*|swoop|battle|plot(?:s|ting)?|pursu\w*|approach(?:es|ed)?|exit|move|sign(?:s|ing)?|join(?:s|ing)?|leav(?:e|ing)|transfer)\b/],
];

/** כותרת על שחקן אחד לכל היותר. כשיש כמה, אי אפשר לדעת על מי מהם מדובר. */
export const isSolo = (i: Pick<NewsItem, "players" | "names">) => i.players.length + (i.names?.length ?? 0) <= 1;

/** מה הכותרת אומרת על השלב. "אל תשללו" זו לא שלילה. */
export function readStage(title: string): Stage | null {
  const text = fold(title).replace(/\b(?:don.?t|can.?t|not) rule out\b/g, " ");
  return STAGES.find(([, re]) => re.test(text))?.[0] ?? null;
}

/** "Chelsea sign X", "X joins Spurs on loan". לא "want to sign" ולא שאלה. */
const SIGNED = new RegExp(String.raw`${HAPPENED}\b(?:signs?|signed|joins?|joined|seals?|sealed|announces?|announced|completes?|completed)\b`);
/** דברים אחרים שחותמים עליהם, ומעברים ישנים */
const NOT_SIGNED = /\b(?:signed off|signs? (?:of|that|up)\b|sponsor|kit deal|race|battle|chase|hunt|queue|joined by|join forces|fail(?:s|ed)?|(?:set|close|hop(?:e|es|ing)|wants?|looking|keen|ready|poised|plan(?:s|ning)?) to|ever signed|agent|coach|manager|head of|director|women)\b/;
/** כותרת שמדווחת שחתימה נסגרה, גם אם היא היחידה */
export function isDone(title: string): boolean {
  const text = fold(title); const stage = readStage(title);
  if (/\?/.test(title) || stage === "stays" || stage === "unlikely" || NOT_SIGNED.test(text)) return false;
  return stage === "agreed" || SIGNED.test(text);
}

const NAME = /(?<![\p{L}\p{N}])\p{Lu}\p{Ll}[\p{L}'’-]*(?:\s+(?:(?:de|da|dos|van|der|den|el|al)\s+)?\p{Lu}\p{Ll}[\p{L}'’-]*){1,2}(?![\p{L}\p{N}])/gu;
/** מילים שפותחות כותרת באות גדולה, או שהן לא שם של שחקן */
const NOT_NAME = /^(?:papers|transfer|transfers|january|premier|league|champions|exclusive|sources?|report|reports|why|how|the|every|latest|live|star|summer|world|cup|la|liga|serie|sky|sports?|fabrizio|romano|deadline|day|done|deal|new|gossip|paper|talk|centre|center|boxing|christmas|monday|tuesday|wednesday|thursday|friday|saturday|sunday|sell|buy|sign|watch|inside|meet|who|what|when|where|should|would|does|did|has|have|man|report|and|but|could|will|can|is|are|as|if|not|ex)$/;

/** שמות של שתי מילים לפחות, אחרי שמורידים קבוצות ומילים כלליות. מי מהם באמת שחקן נבדק מול ESPN. */
export function namesIn(title: string): string[] {
  let text = title.replace(/[’']s\b/g, " |");
  for (const { team } of clubsIn(title)) {
    // הקבוצות נמחקות לפי הכינוי, בלי להתחשב באותיות גדולות
    text = text.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${ALIASES[team]})(?![\\p{L}\\p{N}])`, "giu"), "|");
  }
  const clean = text.split(/\s+/).map((w) => (NOT_NAME.test(fold(w).replace(/[^a-z]/g, "")) ? "|" : w)).join(" ");
  return [...new Set([...clean.matchAll(NAME)].map((m) => m[0]))];
}

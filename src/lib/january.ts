/**
 * חלון ינואר: מעברים שנחקרו ונכתבו ידנית. הלוגיקה ב-transfers.ts, כאן רק הנתונים.
 * כל עוד לא חתם, זו הערכה לפי הדיווחים ולא עובדה. לעדכון: משנים פריט ואת UPDATED.
 * כותרות חדשות, הודעות מעבר רשמיות ושחקנים שנוספו ל-FPL מגיעים לבד.
 */
import type { Transfer } from "./transfers";

export const WINDOW = { opens: "2027-01-01T00:00:00Z", closes: "2027-02-01T23:00:00Z" } as const;
export const UPDATED = "2026-12-30";

/** מושאלים בין קבוצות מהליגה. לפי חוק V.7.2 הם לא משחקים נגד הקבוצה המשאילה, אלא אם שתי הקבוצות הסכימו בכתב. */
export const LOANS: { find: string; team: string; parent: string }[] = [
  { find: "marmoush", team: "TOT", parent: "MCI" },
  { find: "mudryk", team: "TOT", parent: "CHE" },
  { find: "grealish", team: "EVE", parent: "MCI" },
  { find: "danso", team: "SUN", parent: "TOT" },
  { find: "garnacho", team: "AVL", parent: "CHE" },
  { find: "guessand", team: "CRY", parent: "AVL" },
  { find: "disasi", team: "CRY", parent: "CHE" },
  { find: "mfuni", team: "COV", parent: "MCI" },
];

export const TRANSFERS: Transfer[] = [
  /* ---------- מגיעים מחוץ לליגה ---------- */
  {
    dir: "in", name: "Djylian N'Guessan", find: "guessan", from: "Saint-Étienne", to: "LIV", type: 4, stage: "agreed",
    photos: { fotmob: 1703371 },
    note: "בן 18. נחתם כבר בספטמבר והושאל לברסט. לפי The Athletic (29.12) ההשאלה מתקצרת והוא מגיע בתחילת ינואר.",
    draft: "מתוכנן לנוער עד גיל 21 ולגיבוי בחוד. שיחק רק 103 דקות בברסט, אז לא כדאי לתפוס עליו מקום.",
    source: { name: "Empire of the Kop", url: "https://www.empireofthekop.com/2026/12/29/liverpool-set-for-huge-transfer-boost-january-new-striker-set-to-arrive/" },
  },
  {
    dir: "in", name: "Roberto Fernández", find: "roberto fernandez", from: "Espanyol", to: "EVE", type: 4, stage: "talks",
    photos: { fotmob: 1252373 },
    note: "Everton מוכנה לשלם את סעיף השחרור, 29 מיליון פאונד, לפני שהוא מתייקר באמצע ינואר. ארסנל ויונייטד ברקע, וההחלטה אצל השחקן.",
    draft: "10 שערים העונה. ב-Everton יתחרה עם Barry על מקום החלוץ. הכי מעניין ברשימה אם זה נסגר.",
    source: { name: "OneFootball", url: "https://onefootball.com/en/news/everton-prepare-to-trigger-roberto-fernandezs-release-clause-44040243" },
  },
  {
    dir: "in", name: "Lamine Camara", find: "camara", from: "Monaco", to: "LIV", type: 3, stage: "talks",
    photos: { fotmob: 1436305 },
    note: "ליברפול מכינה הצעה ראשונה, ומונאקו תחת לחץ למכור. ליברפול כנראה צריכה קודם למכור שחקן.",
    draft: "קשר אחורי: בעיקר נקודות מפעולות הגנה, פחות משערים.",
    source: { name: "This Is Anfield", url: "https://www.thisisanfield.com/2026/12/why-monaco-need-to-sell-liverpool-target-lamine-camara-january/" },
  },
  {
    dir: "in", name: "Younes Ebnoutalib", find: "ebnoutalib", from: "Frankfurt", to: "TOT", type: 4, stage: "talks",
    photos: { fotmob: 1447050 },
    note: "ספרס יצרה קשר אחרי שמכרה את Richarlison. לפי Bild פרנקפורט פתוחה למכירה, סביב 45 מיליון יורו. גם באיירן ודורטמונד עוקבות.",
    draft: "13 שערים העונה, וספרס מחפשת חלוץ ראשון. אם יחתום, הוא יעד waiver ראשון, ו-Marmoush עלול לאבד דקות.",
    source: { name: "TEAMtalk", url: "https://www.teamtalk.com/tottenham-hotspur/door-opens-spurs-sign-13-goal-striker-making-headlines-germany" },
  },
  {
    dir: "in", name: "Oscar Gloukh", find: "gloukh", from: "Ajax", to: "NEW", type: 3, stage: "interest",
    photos: { espn: 325609, fotmob: 1337911 },
    note: "ניוקאסל, ספרס ועוד קבוצות מהליגה עוקבות אחריו. גם לייפציג רואה בו מחליף אפשרי ל-Nusa. אין דיווח על הצעה.",
    draft: "קשר התקפי. שווה מעקב, אבל מוקדם לבנות עליו.",
    source: { name: "BBC, Yahoo Sports", url: "https://sports.yahoo.com/soccer/articles/gossip-spurs-target-gloukh-gakpo-082754956.html" },
  },
  {
    dir: "in", name: "John Stones", find: "john stones", from: "Inter", to: "MUN", type: 2, stage: "interest",
    photos: { fotmob: 263653 },
    note: "עשוי לעזוב את אינטר כבר בינואר. יונייטד ו-Everton מתעניינות, לפי דיווח שלא אושר במקורות נוספים.",
    draft: "בלם. שווה רק אם יפתח קבוע.",
    source: { name: "The False 9", url: "https://thefalse9.com/2026/12/man-utd-transfer-news-today-30-december-2026.html" },
  },
  {
    dir: "in", name: "Lloyd Kelly", find: "lloyd kelly", from: "Juventus", to: "MUN", type: 2, stage: "interest",
    photos: { fotmob: 819215 },
    note: "לפי Sky Sports יונייטד בודקת אותו ואת תנאי העסקה. עוד אין הצעה.",
    draft: "מגן שמאלי או בלם. ביונייטד יש פצועים בהגנה, אז ייתכן שיפתח.",
    source: { name: "The False 9", url: "https://thefalse9.com/2026/12/transfer-news-today-30-december-2026.html" },
  },
  {
    dir: "in", name: "Álvaro Carreras", find: "carreras", from: "Real Madrid", to: "LIV", type: 2, stage: "interest",
    photos: { fotmob: 1190025 },
    note: "ליברפול, צ'לסי ורומא התעניינו בו, לפי דיווח בספרד.",
    draft: "מגן שמאלי. אם יגיע לצ'לסי או לליברפול, מישהו שם מאבד דקות.",
    source: { name: "BBC, Yahoo Sports", url: "https://sports.yahoo.com/soccer/articles/gossip-premier-league-european-interest-085300899.html" },
  },
  {
    dir: "in", name: "Ruben Loftus-Cheek", find: "loftus cheek", from: "Milan", to: "COV", type: 3, stage: "interest",
    photos: { fotmob: 604982 },
    note: "הוזכר כאפשרות לקובנטרי בקישור. בעדיפות ראשונה הם מחפשים חלוץ מנוסה.",
    draft: "ישחק הרבה אם יגיע, בקבוצה שמבקיעה מעט.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    dir: "in", name: "Antonio Nusa", find: "nusa", from: "RB Leipzig", to: "ARS", type: 3, stage: "unlikely",
    photos: { fotmob: 1248482 },
    note: "יש דיווחים על הסכמה עקרונית עם השחקן, אבל לייפציג הודיעה שהוא נשאר ותשקול רק הצעה של הרבה מעל 100 מיליון יורו.",
    draft: "תקרה גבוהה, אבל כנראה סיפור לקיץ.",
    source: { name: "The False 9", url: "https://thefalse9.com/2026/12/nusa-arsenal-leipzig-rule-out-january-teamtalk-terms-22-december.html" },
  },
  {
    dir: "in", name: "Jarell Quansah", find: "quansah", from: "Leverkusen", to: "CHE", type: 2, stage: "unlikely",
    photos: { fotmob: 1107620 },
    note: "צ'לסי ויונייטד רוצות אותו, ולפי דיווח יונייטד כבר גיששה. לפי Romano הוא לא זז כרגע.",
    draft: "בלם. שווה רק אם יפתח קבוע.",
    source: { name: "EPLNews", url: "https://eplnews.com/january-transfer-window-2027/" },
  },
  {
    dir: "in", name: "Ivan Toney", find: "toney", from: "Al-Ahli", to: "MUN", type: 4, stage: "unlikely",
    photos: { fotmob: 408987 },
    note: "יונייטד וניוקאסל רוצות חלוץ, אבל לפי Sky העסקה קשה כלכלית לניוקאסל. בסוף נובמבר הוא עצמו הכחיש חזרה בינואר.",
    draft: "אם יפתיע ויגיע, הוא יעד waiver ראשון.",
    source: { name: "Tribuna", url: "https://tribuna.com/en/news/2026-11-30-ivan-toney-shuts-down-january-transfer-links-amid-premier-league-interest/" },
  },
  {
    dir: "in", name: "Mohamed Simakan", find: "simakan", from: "Al-Nassr", to: "MUN", type: 2, stage: "unlikely",
    photos: { fotmob: 1039600 },
    note: "יונייטד פנתה, אבל לפי Romano בסעודיה לא מוכנים להשאיל אותו בינואר.",
    draft: "אין מה לחכות לו.",
    source: { name: "Football365", url: "https://www.football365.com/news/man-utd-romano-reveals-decision-simakan-joining-red-devils-striker-solution" },
  },

  /* ---------- כבר בליגה ---------- */
  {
    dir: "move", name: "Richarlison", find: "richarlison", from: "TOT", to: "Trabzonspor", stage: "official",
    note: "ספרס אישרה ב-24.12. עובר כשהחלון נפתח, ב-1.1.",
    draft: "עוזב את הליגה. לא היה רשום לסגל של ספרס, אז אין לו ערך.",
    source: { name: "EPLNews", url: "https://eplnews.com/january-transfer-window-2027/" },
  },
  {
    dir: "move", name: "Fábio Carvalho", find: "fabio carvalho", from: "BRE", to: "HUL", stage: "talks",
    note: "כבר היו שיחות ראשונות עם האל. ברנטפורד לא תשאיל אותו לקבוצה מהליגה, אז האל תצטרך לקנות. גם ליון ו-PSV מתעניינות.",
    draft: "בהאל יקבל יותר דקות. לעקוב, לא לקחת עדיין.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    dir: "move", name: "Michael Keane", find: "keane", from: "EVE", to: "CRY", stage: "talks",
    note: "פאלאס הציעה 3 מיליון פאונד. החוזה שלו נגמר בקיץ.",
    draft: "אם יעבור, יכול לפתוח בהגנה של פאלאס.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    dir: "move", name: "Alejandro Garnacho", find: "garnacho", from: "AVL", to: null, stage: "wants_out",
    note: "ביקש לעזוב בינואר, ו-Emery אישר זאת. הוא מושאל מצ'לסי, אז גם היא צריכה להסכים. רומא ופנרבחצ'ה בתמונה.",
    draft: "שיחק מעט מאוד, ועלול לעזוב את הליגה. לא להחזיק.",
    source: { name: "Yahoo Sports", url: "https://sports.yahoo.com/soccer/articles/chelsea-offer-aston-villa-loanee-101400410.html" },
  },
  {
    dir: "move", name: "Tammy Abraham", find: "abraham", from: "AVL", to: null, stage: "wants_out",
    note: "רוצה לעזוב, ווילה מוכנה לשחרר. עוד לא ידוע לאן.",
    draft: "שווה בדיקה מחדש אם יעבור לקבוצה בליגה שמחפשת חלוץ.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    dir: "move", name: "Wesley Fofana", find: "wesley fofana", from: "CHE", to: null, stage: "for_sale",
    note: "לפי ה-Standard צ'לסי פתוחה למכור אותו, אבל לא להשאיל.",
    draft: "מחוץ לתוכניות. לא להחזיק.",
    source: { name: "BBC, Yahoo Sports", url: "https://sports.yahoo.com/soccer/articles/gossip-blues-open-selling-fofana-081238052.html" },
  },
  {
    dir: "move", name: "Amad Diallo", find: "amad", from: "MUN", to: "Milan", stage: "interest",
    note: "יונייטד עשויה למכור. Milan רוצה אותו סביב 50 מיליון פאונד, וגם PSG מתעניינת. עוד לא דווח על הצעה.",
    draft: "מי שמחזיק בו עלול להישאר בלי שחקן. כדאי להכין מחליף.",
    source: { name: "BBC, Yahoo Sports", url: "https://sports.yahoo.com/soccer/articles/gossip-man-utds-amad-demand-082248139.html" },
  },
  {
    dir: "move", name: "Alex Scott", find: "scott", from: "BOU", to: "CHE", stage: "interest",
    note: "צ'לסי כבר דיברה עליו, אבל לא רוצה לשלם את המחיר: יותר מ-100 מיליון פאונד. גם ארסנל וליברפול מתעניינות.",
    draft: "בצ'לסי התחרות על המקום קשה יותר. בינתיים אין מה לשנות.",
    source: { name: "Football365", url: "https://football365.com/news/arsenal-liverpool-chelsea-alex-scott-transfer-romano" },
  },
  {
    dir: "move", name: "Cody Gakpo", find: "gakpo", from: "LIV", to: "TOT", stage: "interest",
    note: "ספרס רוצה לחדש את הניסיון מהקיץ. דיווח יחיד מצרפת.",
    draft: "בספרס כנראה היה פותח יותר. לא לפעול לפי זה עדיין.",
    source: { name: "BBC, Yahoo Sports", url: "https://sports.yahoo.com/soccer/articles/gossip-spurs-resume-interest-liverpools-085350285.html" },
  },
  {
    dir: "move", name: "Lewis Hall", find: "hall", from: "NEW", to: "MUN", stage: "interest",
    note: "נמצא ברשימת המגנים השמאליים של יונייטד. לא דווח על הצעה.",
    draft: "גם אם יעבור, הוא נשאר בליגה. להמשיך להחזיק.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    dir: "move", name: "Rayan Aït-Nouri", find: "nouri", from: "MCI", to: "Atlético Madrid", stage: "interest",
    note: "אתלטיקו ורומא רוצות אותו.",
    draft: "אם יעזוב, המגנים האחרים של סיטי ירוויחו דקות.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    dir: "move", name: "Nick Pope", find: "pope", from: "NEW", to: "IPS", stage: "interest",
    note: "איפסוויץ' מחפשת שוער, והוא אחד מכמה מועמדים.",
    draft: "שם כנראה יפתח, אבל מאחורי הגנה חלשה: הרבה הצלות, מעט שערים נקיים.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    dir: "move", name: "Evann Guessand", find: "guessand", from: "CRY", to: "SUN", stage: "interest",
    note: "מושאל מווילה. פאלאס פתוחה לסיים את ההשאלה, וסנדרלנד הוזכרה כיעד.",
    draft: "סנדרלנד מחפשת חלוץ, אז שם היה מקבל דקות.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    dir: "move", name: "Joshua Zirkzee", find: "zirkzee", from: "MUN", to: "EVE", stage: "interest",
    note: "יכול לעזוב רק אם יונייטד תביא חלוץ. Everton עשויה לחזור אליו.",
    draft: "תלוי בשרשרת שלמה של עסקאות. לא לחכות לו.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    dir: "move", name: "Federico Chiesa", find: "chiesa", from: "LIV", to: null, stage: "interest",
    note: "קבוצות מאיטליה מתעניינות, והוא עוד לא החליט.",
    draft: "אין סיבה להחזיק.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    dir: "move", name: "Gianluigi Donnarumma", find: "donnarumma", from: "MCI", to: "Inter", stage: "interest",
    note: "אינטר מתעניינת, אבל המחיר והשכר עלולים להפיל את זה.",
    draft: "מוקדם מדי. מי שמחזיק בו צריך רק לדעת.",
    source: { name: "The False 9", url: "https://thefalse9.com/2026/12/transfer-news-today-30-december-2026.html" },
  },
  {
    dir: "move", name: "Rayan Cherki", find: "cherki", from: "MCI", to: null, stage: "unlikely",
    note: "לפי L'Équipe הוא פתוח לעזוב כבר בינואר בגלל היחסים עם Maresca, אבל סיטי לא מתכוונת למכור באמצע העונה.",
    draft: "הסיכון הקרוב הוא דקות ולא מעבר: פתח ב-2 מ-6 המחזורים האחרונים, והוחלף אחרי שעה מול אברטון (29.12).",
    source: { name: "Get French Football News", url: "https://www.getfootballnewsfrance.com/2026/rayan-cherki-considering-potentially-departing-manchester-city-this-winter-but/" },
  },
  {
    dir: "move", name: "Malo Gusto", find: "gusto", from: "CHE", to: null, stage: "stays",
    note: "יונייטד וסיטי התעניינו, אבל ב-27.12 המאמן Alonso אמר שהוא בטוח נשאר.",
    draft: "נשאר, אבל לא פותח קבוע. לבדוק הרכב לפני כל מחזור.",
    source: { name: "TEAMtalk", url: "https://www.teamtalk.com/news/man-utd-transfer-news-malo-gusto-chelsea-reach-final-decision-sale-january" },
  },
  {
    dir: "move", name: "Eli Junior Kroupi", find: "kroupi", from: "BOU", to: null, stage: "stays",
    note: "כמה קבוצות גדולות רוצות אותו, ובהן סיטי, אבל בינואר הוא יעלה יותר מ-120 מיליון פאונד. בסיטי אמרו שלא מתוכננת החתמה.",
    draft: "כנראה נשאר בבורנמות'. אפשר להמשיך להחזיק.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
  {
    dir: "move", name: "Jean-Philippe Mateta", find: "mateta", from: "CRY", to: null, stage: "stays",
    note: "יונייטד ויובנטוס רוצות אותו, אבל פאלאס מסרבת למכור והמאמן אומר שהוא נשאר עד הקיץ.",
    draft: "כשיחזור מהפציעה, Nketiah יאבד דקות ופנדלים.",
    source: { name: "Sky Sports", url: "https://www.skysports.com/football/news/13626605/premier-league-transfer-news-what-every-club-plans-to-do-in-2027-january-window" },
  },
];

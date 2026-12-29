/** ערכות הצבע. הצבעים עצמם ב-globals.css, כאן רק השמות והדוגמית לבורר. */
export const THEMES = [
  { id: "sun", name: "שמש", swatch: ["#ffd02e", "#dff1ff", "#1554e0", "#22b266"] },
  { id: "party", name: "פסטיבל", swatch: ["#4b2fc4", "#35208f", "#ffd84a", "#ff7eb0"] },
  { id: "night", name: "לילה", swatch: ["#0f2a32", "#1e4752", "#ffd54a", "#17694a"] },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export const DEFAULT_THEME: ThemeId = "sun";

/** רץ לפני הציור הראשון, כדי שהדף לא יהבהב בצבעים הלא נכונים */
export const themeScript = `try{var t=JSON.parse(localStorage.getItem("draftfantasy")).state.theme;if(${JSON.stringify(THEMES.map((t) => t.id))}.indexOf(t)>-1)document.documentElement.dataset.theme=t}catch(e){}`;

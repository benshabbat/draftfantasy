import "server-only";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { fold } from "@/lib/text";

/** קבצים של המשתמש בתיקייה בתוך public: שם הקובץ בלי סיומת, אל הכתובת שלו */
async function images(folder: "players" | "teams", prefix = ""): Promise<[string, string][]> {
  const files = await readdir(path.join(/*turbopackIgnore: true*/ process.cwd(), "public", folder)).catch(() => []);
  return files.filter((f) => /\.(png|jpe?g|webp|avif|svg)$/i.test(f))
    .map((f) => [prefix + fold(f.replace(/\.\w+$/, "").trim()), `/${folder}/${encodeURIComponent(f)}`]);
}

/**
 * תמונות שהמשתמש שם בעצמו. התיקיות לא נשמרות ב-git.
 * public/players: שם השחקן כמו באתר או המספר שלו ב-FPL (Cherki.png, 399.webp).
 * public/teams: הקיצור של הקבוצה (MCI.png).
 */
export async function getPhotos(): Promise<Record<string, string>> {
  return Object.fromEntries((await Promise.all([images("players"), images("teams", "team:")])).flat());
}

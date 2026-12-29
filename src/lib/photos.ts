import "server-only";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { fold } from "./text";

/**
 * תמונות שהמשתמש שם בעצמו ב-public/players. שם הקובץ הוא שם השחקן כמו באתר או המספר שלו ב-FPL:
 * Cherki.png או 399.webp. התיקייה לא נשמרת ב-git.
 */
export async function getPhotos(): Promise<Record<string, string>> {
  const files = await readdir(path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "players")).catch(() => []);
  return Object.fromEntries(
    files.filter((f) => /\.(png|jpe?g|webp|avif)$/i.test(f)).map((f) => [fold(f.replace(/\.\w+$/, "").trim()), `/players/${encodeURIComponent(f)}`]),
  );
}

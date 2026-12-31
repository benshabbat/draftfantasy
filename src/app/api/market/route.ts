import { getMarket } from "@/lib/fpl";
import { getNews } from "@/lib/news";
import { json } from "@/lib/route";

/** השוק לא מחכה לאתרי החדשות: אם הם איטיים, משתמשים ברשימה שנחקרה */
const PATIENCE = 3000;
const liveList = () => Promise.race([
  getNews().then((n) => n.transfers, () => undefined),
  new Promise<undefined>((done) => setTimeout(done, PATIENCE)),
]);

export const GET = () => json("market", async () => getMarket(await liveList()));

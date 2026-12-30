/** מזהים חיצוניים שנבדקו מול פרטי השחקן. כתובת ישירה משמשת כשאין תמונה בשני המאגרים. */
export interface PhotoIds {
  espn?: number;
  fotmob?: number;
  url?: string;
}

/** המפתח הוא code הקבוע של FPL, ולא מספר הדראפט שמשתנה בכל עונה. */
const BY_CODE: Record<number, PhotoIds> = {
  72147: { espn: 132233 }, // Marco Bizot
  105666: { fotmob: 288880 }, // Jack Butland
  106921: { espn: 167192 }, // Gerónimo Rulli
  121709: { espn: 195738 }, // Walter Benítez
  155405: { fotmob: 609755 }, // Kalvin Phillips
  155465: { espn: 184550 }, // Michael Zetterer
  200641: { espn: 227794, fotmob: 748382 }, // Reiss Nelson
  200785: { espn: 222776 }, // Tyler Adams
  204120: { espn: 216017 }, // Olivier Boscagli
  210462: { espn: 213718 }, // Ibrahim Sangaré
  213292: { fotmob: 656495 }, // David Akintola
  221466: { espn: 233945 }, // Marcos Senesi
  221820: { espn: 233937 }, // Lisandro Martínez
  230001: { espn: 239350 }, // Noussair Mazraoui
  232356: { fotmob: 1341017 }, // Jenson Jones
  232892: { espn: 263110 }, // Calvin Bassey
  240514: { espn: 246244 }, // Kjell Scherpen
  241117: { espn: 246825 }, // Azor Matusiwa
  243298: { espn: 249524 }, // Cody Gakpo
  243526: { espn: 250166 }, // Gabriel Gudmundsson
  247412: { espn: 252747 }, // Jørgen Strand Larsen
  248857: { espn: 293236 }, // Noni Madueke
  427623: { espn: 272585 }, // Chris Richards
  427637: { espn: 259653 }, // Brenden Aaronson
  431639: { espn: 261598 }, // Zian Flemming
  436893: { espn: 280764 }, // Julián Araujo
  441264: { espn: 282229 }, // Brian Brobbey
  441266: { espn: 274632 }, // Ryan Gravenberch
  445122: { espn: 282716 }, // Jurriën Timber
  450063: { espn: 282230 }, // Quinten Timber
  451284: { espn: 281139 }, // Milan van Ewijk
  457569: { espn: 289824 }, // Djordje Petrovic
  460842: { espn: 266599 }, // Mohammed Kudus
  462491: { fotmob: 1249634 }, // Luke Chambers
  465525: { fotmob: 1178514 }, // Eliot Matazo
  467779: { espn: 282186 }, // Mats Wieffer
  469142: { espn: 282583 }, // Jan Paul van Hecke
  477547: { fotmob: 1222770 }, // Leo Fuhr Hjelde
  480455: { espn: 286965 }, // Jarrad Branthwaite
  489580: { fotmob: 1076952 }, // Calvin Ramsay
  490161: { fotmob: 1136450 }, // Abu Kamara
  493362: { espn: 332962 }, // Xavi Simons
  494950: { fotmob: 1184696 }, // Harvey Cartwright
  496177: { fotmob: 1513790 }, // Jacob Knightbridge
  498016: { espn: 301449 }, // Robin Roefs
  499716: { fotmob: 1531854 }, // James Rowswell
  499726: { fotmob: 1431275 }, // Callum Olusesi
  500957: { fotmob: 1197548 }, // Enis Destan
  503037: { espn: 304871 }, // Emmanuel Emegha
  505079: { fotmob: 1587812 }, // Alfie McNally
  519440: { fotmob: 1553711 }, // Wellity Lucky
  536108: { fotmob: 1524184 }, // Luca Gunter
  538638: { fotmob: 1524716 }, // Tyler Bindon
  543295: { espn: 321081 }, // Antoni Milambo
  546600: { espn: 324582, fotmob: 1348497 }, // Kayne van Oevelen
  549653: { fotmob: 1292100 }, // Norman Bassette
  551210: { espn: 353951 }, // Jorrel Hato
  551262: { fotmob: 1334842 }, // Jahnoah Markelo
  554054: { fotmob: 1682403 }, // Kaden Braithwaite
  565410: { fotmob: 1797386 }, // George Pickford
  567119: { fotmob: 1346113 }, // Shumaira Mheuka
  569577: { fotmob: 1442496 }, // Triston Rowe
  570929: { fotmob: 1630719 }, // Jack Whittaker
  571380: { fotmob: 1553189 }, // Luka Lynch
  576620: { fotmob: 1607328 }, // Bendito Mantato
  576622: { fotmob: 1726964 }, // Daniel Armer
  590014: { fotmob: 1422586 }, // Rio Cardines
  590039: { fotmob: 1463282 }, // Divine Mukasa
  592031: { espn: 348787 }, // Yankuba Minteh
  595085: { fotmob: 1844097 }, // Grady McDonnell
  595480: { fotmob: 1726962 }, // Floyd Samba
  596047: { espn: 375738, fotmob: 1557220 }, // Chido Obi
  601767: { fotmob: 1622265 }, // Vakhtang Salia
  605845: { fotmob: 1692749 }, // Dino Kaiser
  606713: { fotmob: 1526695 }, // Reece Munro
  616069: { fotmob: 1631628 }, // Macaulay Zepa
  628799: { fotmob: 1603944 }, // Dan Casey
  629397: { fotmob: 1526413 }, // Kai Andrews
  629583: { fotmob: 1720859 }, // Tom Proctor
  645618: { fotmob: 1639163 }, // Bradley Burrowes
  655585: { url: "https://images.ctfassets.net/9ec6988xevcz/2JR1K6eQVcq9SjJr8JZKH8/da5507126aed8d31cf256ec5da878bde/Michael_Mills__Introducing_.JPG?w=192&h=192&fit=thumb&f=face" }, // Michael Mills
  661016: { fotmob: 1720273 }, // Younes Ibrahim
  661313: { fotmob: 1829355 }, // Juan Angulo
  669042: { url: "/portraits/669042.jpg" }, // Ben Robinson
  671875: { fotmob: 1816289 }, // Kyran Thompson
  672492: { fotmob: 1700817 }, // Joél Drakes-Thomas
  677945: { fotmob: 1692224 }, // Will Wright
  684268: { url: "https://img.a.transfermarkt.technology/portrait/big/1231179-1761083629.jpg?lm=4711" }, // George Shepherd
  697694: { fotmob: 2251524 }, // Lucca Benetton
  718875: { fotmob: 1933860 }, // Talla Ndiaye
  749271: { fotmob: 2146876 }, // Afner Bernardinho Cá
};

/** למועמדים מחוץ לליגה עוד אין קוד FPL. המזהים שלהם שמורים ברשימת המעברים. */
export function playerPhotos(player?: number | PhotoIds): string[] {
  const ids = typeof player === "number" ? BY_CODE[player] : player;
  if (!ids) return [];
  const urls: string[] = [];
  if (ids.espn) urls.push(`https://a.espncdn.com/combiner/i?img=/i/headshots/soccer/players/full/${ids.espn}.png&w=220&h=160`);
  if (ids.fotmob) urls.push(`https://images.fotmob.com/image_resources/playerimages/${ids.fotmob}.png`);
  if (ids.url) urls.push(ids.url);
  return urls;
}

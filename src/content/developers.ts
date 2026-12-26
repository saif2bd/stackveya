/**
 * "Meet the Developers" (About page). Facts are exactly as supplied by the team; no biographies,
 * roles, achievements or social links are added. Photos are the team's own, only cropped and resized.
 *
 * Personal email addresses are NOT shown until every developer has confirmed they may be published.
 * To publish them, set SHOW_PERSONAL_EMAILS to true. University addresses are always shown.
 */
export const SHOW_PERSONAL_EMAILS = false;

export type Developer = { name: string; programme: string; university: string; universityEmail: string; personalEmail: string; photo: string; photoAlt: string };

const programme = "Bachelor of Computer Science Student";
const university = "Albukhary International University";

export const developers: Developer[] = [
  { name: "Nay Paing Oo", programme, university, universityEmail: "naypaing.oo@student.aiu.edu.my", personalEmail: "naypaingoohaysham@gmail.com", photo: "/developers/nay-paing-oo.jpg", photoAlt: "Portrait of Nay Paing Oo" },
  { name: "Mohammad Saiful Islam", programme, university, universityEmail: "msaiful.islam@student.aiu.edu.my", personalEmail: "saiful.238161@gmail.com", photo: "/developers/mohammad-saiful-islam.jpg", photoAlt: "Portrait of Mohammad Saiful Islam" },
  { name: "Khin Pwint Yati Maung", programme, university, universityEmail: "pwintyati.maung@student.aiu.edu.my", personalEmail: "khinpwintyadimaung@gmail.com", photo: "/developers/khin-pwint-yati-maung.jpg", photoAlt: "Portrait of Khin Pwint Yati Maung" },
];

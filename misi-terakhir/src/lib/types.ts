export type Person = "zahra" | "ananda";
export const NAMES: Record<Person, string> = { zahra: "Zahra", ananda: "Ananda" };
export const other = (p: Person): Person => (p === "zahra" ? "ananda" : "zahra");

export type MissionId = "message" | "soundtrack" | "location" | "letter" | "gallery" | "twin";

export interface MissionText {
  /** SHA-256 of each accepted answer, after normalising. */
  answers: string[];
  question: string;
  hint: string;
  reward: string;
}

/** Everything Ananda writes, as it travels inside the invite link. */
export interface Content {
  v: 1;
  seed: string;
  whatsapp: string;
  spotify: string;
  lat: number | null;
  lng: number | null;
  subject: string;
  hqNote: string;
  secret: string;
  finalLetter: string;
  missions: Record<"message" | "soundtrack" | "location" | "letter", MissionText>;
  perspectives: { id: string; title: string; text: string }[];
  hidden: Record<string, string>;
}

export interface Memory {
  id: string;
  by: Person;
  promptId: string;
  title: string;
  text: string;
  photos: { id: string; caption: string }[];
  voice?: string;
  favourite: boolean;
  source: "archive" | "mission" | "day";
  at: number;
}

export interface Nominee {
  id: string;
  title: string;
  photo?: string;
}

export interface AwardResult {
  nominees: Nominee[];
  winner: string;
  why: string;
  at: number;
}

export type DestCategory =
  | "romantic" | "cafe" | "culinary" | "hidden" | "scenic" | "shopping" | "night" | "random";

export interface Destination {
  id: string;
  by: Person;
  wantedBy: Person[];
  name: string;
  lat: number | null;
  lng: number | null;
  mapsUrl: string;
  category: DestCategory;
  why: string;
  plan: string;
  priority: 1 | 2 | 3;
  photo?: string;
  status: "wish" | "visited" | "revisit";
  at: number;
}

export interface FutureShot {
  destId: string;
  concept: string;
  photo?: string;
}

export interface Surprise {
  choice: string;
  custom: string;
}

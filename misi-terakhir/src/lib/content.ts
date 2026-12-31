import { hashAnswer } from "./answers";
import type { Content, MissionId, MissionText } from "./types";

const TEXT: MissionText = { answers: [], question: "", hint: "", reward: "" };

export const EMPTY_CONTENT: Content = {
  v: 1,
  seed: "misi-terakhir-2026",
  whatsapp: "",
  spotify: "",
  lat: null,
  lng: null,
  subject: "",
  hqNote: "",
  secret: "",
  finalLetter: "",
  missions: { message: TEXT, soundtrack: TEXT, location: TEXT, letter: TEXT },
  perspectives: [],
  hidden: {},
};

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {});
export const str = (v: unknown, max = 4000): string => (typeof v === "string" ? v.slice(0, max) : "");

export function cleanSpotify(v: unknown): string {
  try {
    const u = new URL(str(v, 500));
    return u.protocol === "https:" && (u.hostname === "open.spotify.com" || u.hostname === "spotify.link")
      ? u.toString()
      : "";
  } catch {
    return "";
  }
}

/** 0812… and +62 812… both become the 62812… form that wa.me needs. */
export function cleanPhone(v: unknown): string {
  const d = str(v, 40).replace(/\D/g, "");
  const n = d.startsWith("0") ? `62${d.slice(1)}` : d;
  return n.length >= 9 && n.length <= 15 ? n : "";
}

const coord = (v: unknown, max: number) =>
  typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= max ? v : null;

function missionText(v: unknown): MissionText {
  const o = obj(v);
  return {
    answers: Array.isArray(o.answers) ? o.answers.map((a) => str(a, 24)).filter(Boolean).slice(0, 10) : [],
    question: str(o.question),
    hint: str(o.hint),
    reward: str(o.reward),
  };
}

/** The link can be edited by anyone who holds it, so nothing in it is trusted. */
export function parseContent(v: unknown): Content {
  const o = obj(v);
  const m = obj(o.missions);
  const hidden: Record<string, string> = {};
  for (const [k, t] of Object.entries(obj(o.hidden)).slice(0, 10)) if (str(t)) hidden[k] = str(t);
  return {
    v: 1,
    seed: str(o.seed, 60) || EMPTY_CONTENT.seed,
    whatsapp: cleanPhone(o.whatsapp),
    spotify: cleanSpotify(o.spotify),
    lat: coord(o.lat, 90),
    lng: coord(o.lng, 180),
    subject: str(o.subject, 200),
    hqNote: str(o.hqNote),
    secret: str(o.secret),
    finalLetter: str(o.finalLetter, 12000),
    missions: {
      message: missionText(m.message),
      soundtrack: missionText(m.soundtrack),
      location: missionText(m.location),
      letter: missionText(m.letter),
    },
    perspectives: (Array.isArray(o.perspectives) ? o.perspectives : [])
      .slice(0, 12)
      .map((p, i) => ({ id: str(obj(p).id, 40) || `p${i}`, title: str(obj(p).title, 200), text: str(obj(p).text) }))
      .filter((p) => p.title && p.text),
    hidden,
  };
}

/** A mission with missing pieces is left out, so Zahra never meets a dead end. */
export function activeMissions(c: Content): MissionId[] {
  const ready = (k: keyof Content["missions"]) => c.missions[k].answers.length > 0;
  const list: MissionId[] = [];
  if (c.whatsapp && ready("message")) list.push("message");
  if (c.spotify && c.missions.soundtrack.question && ready("soundtrack")) list.push("soundtrack");
  if (c.lat !== null && c.lng !== null && ready("location")) list.push("location");
  if (c.subject && ready("letter")) list.push("letter");
  list.push("gallery");
  return list;
}

/** What Ananda types. Answers stay readable here and never leave his phone. */
export type Draft = Omit<Content, "missions"> & {
  missions: Record<keyof Content["missions"], Omit<MissionText, "answers"> & { answers: string }>;
  letterBody: string;
};

const DRAFT_TEXT = { answers: "", question: "", hint: "", reward: "" };
export const EMPTY_DRAFT: Draft = {
  ...EMPTY_CONTENT,
  missions: { message: DRAFT_TEXT, soundtrack: DRAFT_TEXT, location: DRAFT_TEXT, letter: DRAFT_TEXT },
  letterBody: "",
};

export async function sealDraft(d: Draft): Promise<Content> {
  const missions = {} as Content["missions"];
  for (const k of ["message", "soundtrack", "location", "letter"] as const) {
    const parts = d.missions[k].answers.split(",").map((s) => s.trim()).filter(Boolean);
    missions[k] = { ...d.missions[k], answers: await Promise.all(parts.map(hashAnswer)) };
  }
  // letterBody stays behind: the letter reaches her by email, not by link.
  return parseContent({ ...d, letterBody: undefined, missions });
}

async function pipe(bytes: Uint8Array<ArrayBuffer>, t: CompressionStream | DecompressionStream, max = Infinity) {
  const reader = new Blob([bytes]).stream().pipeThrough(t).getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) throw new Error("Too large");
    chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

export async function encodeContent(c: Content): Promise<string> {
  const packed = await pipe(new TextEncoder().encode(JSON.stringify(c)), new CompressionStream("deflate-raw"));
  let s = "";
  for (const b of packed) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function decodeContent(s: string): Promise<Content> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  const raw = await pipe(bytes, new DecompressionStream("deflate-raw"), 400_000);
  return parseContent(JSON.parse(new TextDecoder().decode(raw)));
}

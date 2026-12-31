import { parseContent, str } from "./content";
import { deleteMedia, readMedia, savePhoto, saveVoice, shrink } from "./photos";
import { useStore, type Data } from "./store";
import type { AwardResult, Content, DestCategory, Destination, Memory, Person } from "./types";
import { DEST_CATEGORIES } from "@/data/prompts";
import { byId } from "@/data/awards";

/** One person's contributions, as a file they hand over themselves. */
export interface Envelope {
  kind: "misi-terakhir-envelope";
  v: 1;
  from: Person;
  at: number;
  memories: Memory[];
  awards: Record<string, AwardResult>;
  destinations: Destination[];
  /** Places the other person added that this one wants too. */
  alsoWants: string[];
  surprise: Data["surprise"][Person];
  shot: Data["shots"][Person];
  postcard: string;
  wishes: Record<string, string>;
  content?: Content;
  media: Record<string, string>;
}

const toDataUrl = (b: Blob) =>
  new Promise<string>((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => no(r.error);
    r.readAsDataURL(b);
  });

export async function packEnvelope(s: Data, withMedia: boolean, content?: Content): Promise<Blob> {
  const me = s.role;
  const memories = s.memories.filter((m) => m.by === me);
  const awards = s.awards[me];
  const destinations = s.destinations.filter((d) => d.by === me);
  const media: Record<string, string> = {};
  if (withMedia) {
    const photos = [
      ...memories.flatMap((m) => m.photos.map((p) => p.id)),
      ...Object.values(awards).flatMap((a) => a.nominees.map((n) => n.photo)),
      ...destinations.map((d) => d.photo),
      s.shots[me]?.photo,
    ];
    for (const id of photos) {
      const blob = id ? await readMedia("p", id) : undefined;
      if (id && blob) media[`p:${id}`] = await toDataUrl(await shrink(blob, 1100, 0.76));
    }
    for (const m of memories) {
      const blob = m.voice ? await readMedia("v", m.voice) : undefined;
      if (m.voice && blob) media[`v:${m.voice}`] = await toDataUrl(blob);
    }
  }
  const env: Envelope = {
    kind: "misi-terakhir-envelope", v: 1, from: me, at: Date.now(),
    memories, awards, destinations,
    alsoWants: s.destinations.filter((d) => d.by !== me && d.wantedBy.includes(me)).map((d) => d.id),
    surprise: s.surprise[me], shot: s.shots[me], postcard: s.postcards[me], wishes: s.wishes[me],
    ...(content ? { content } : {}),
    media,
  };
  return new Blob([JSON.stringify(env)], { type: "text/plain" });
}

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {});
const list = (v: unknown, max = 500): Json[] => (Array.isArray(v) ? v.slice(0, max).map(obj) : []);
const id = (v: unknown) => (typeof v === "string" && /^[\w-]{1,60}$/.test(v) ? v : "");
const num = (v: unknown, max: number) => (typeof v === "number" && Math.abs(v) <= max ? v : null);
const time = (v: unknown) => num(v, 1e14) ?? 0;

/** Rebuilds an envelope field by field; a file from a chat is untrusted input. */
export function parseEnvelope(text: string): Envelope {
  let raw: Json;
  try {
    raw = obj(JSON.parse(text));
  } catch {
    throw new Error("This file isn't an envelope. Choose the file named amplop-….txt.");
  }
  if (raw.kind !== "misi-terakhir-envelope" || (raw.from !== "zahra" && raw.from !== "ananda")) {
    throw new Error("This file isn't an envelope. Choose the file named amplop-….txt.");
  }
  const from: Person = raw.from;

  const awards: Record<string, AwardResult> = {};
  for (const [cat, v] of Object.entries(obj(raw.awards))) {
    if (!byId.has(cat)) continue;
    const a = obj(v);
    const nominees = list(a.nominees, 50)
      .map((n) => ({ id: id(n.id), title: str(n.title, 200), photo: id(n.photo) || undefined }))
      .filter((n) => n.id);
    if (nominees.some((n) => n.id === a.winner)) {
      awards[cat] = { nominees, winner: id(a.winner), why: str(a.why), at: time(a.at) };
    }
  }

  const destinations = list(raw.destinations).flatMap((d): Destination[] => {
    if (!id(d.id) || !str(d.name)) return [];
    const url = str(d.mapsUrl, 2000);
    return [{
      id: id(d.id), by: from, wantedBy: [from],
      name: str(d.name, 200), lat: num(d.lat, 90), lng: num(d.lng, 180),
      mapsUrl: /^https:\/\//.test(url) ? url : "",
      category: (String(d.category) in DEST_CATEGORIES ? d.category : "random") as DestCategory,
      why: str(d.why), plan: str(d.plan),
      priority: d.priority === 1 || d.priority === 2 ? d.priority : 3,
      photo: id(d.photo) || undefined,
      status: d.status === "visited" || d.status === "revisit" ? d.status : "wish",
      at: time(d.at),
    }];
  });

  const media: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj(raw.media))) {
    if (/^[pv]:[\w-]{1,60}$/.test(k) && typeof v === "string" && /^data:(image\/jpeg|audio\/[\w.+-]+)[;,]/.test(v)) media[k] = v;
  }

  const wishes: Record<string, string> = {};
  for (let m = 1; m <= 12; m++) {
    const w = str(obj(raw.wishes)[m], 300);
    if (w) wishes[m] = w;
  }
  const shot = obj(raw.shot);
  const surprise = obj(raw.surprise);
  return {
    kind: "misi-terakhir-envelope", v: 1, from, at: time(raw.at),
    memories: list(raw.memories).filter((m) => id(m.id)).map((m) => ({
      id: id(m.id), by: from, promptId: id(m.promptId), title: str(m.title, 200), text: str(m.text),
      photos: list(m.photos, 30).map((p) => ({ id: id(p.id), caption: str(p.caption, 300) })).filter((p) => p.id),
      voice: id(m.voice) || undefined, favourite: m.favourite === true,
      source: m.source === "mission" || m.source === "day" ? m.source : "archive", at: time(m.at),
    })),
    awards, destinations,
    alsoWants: Array.isArray(raw.alsoWants) ? raw.alsoWants.map(id).filter(Boolean) : [],
    surprise: str(surprise.choice) ? { choice: str(surprise.choice, 200), custom: str(surprise.custom) } : null,
    shot: str(shot.concept) ? { destId: id(shot.destId), concept: str(shot.concept), photo: id(shot.photo) || undefined } : null,
    postcard: str(raw.postcard), wishes,
    content: raw.content ? parseContent(raw.content) : undefined,
    media,
  };
}

/** Replaces that person's side and leaves the other person's side alone. */
export function mergeEnvelope(s: Data, e: Envelope): Partial<Data> {
  const p = e.from;
  const known = new Map(s.destinations.map((d) => [d.id, d]));
  const theirs = e.destinations.map((d) => ({
    ...d,
    wantedBy: [...new Set([p, ...(known.get(d.id)?.wantedBy ?? [])])],
  }));
  const rest = s.destinations.filter((d) => d.by !== p).map((d) => ({
    ...d,
    wantedBy: e.alsoWants.includes(d.id) ? [...new Set([...d.wantedBy, p])] : d.wantedBy.filter((w) => w !== p),
  }));
  const destinations = [...rest, ...theirs];
  return {
    memories: [...s.memories.filter((m) => m.by !== p), ...e.memories],
    awards: { ...s.awards, [p]: e.awards },
    destinations,
    itinerary: s.itinerary.filter((i) => destinations.some((d) => d.id === i)),
    surprise: { ...s.surprise, [p]: e.surprise },
    shots: { ...s.shots, [p]: e.shot },
    postcards: { ...s.postcards, [p]: e.postcard },
    wishes: { ...s.wishes, [p]: e.wishes },
    receivedFrom: { ...s.receivedFrom, [p]: e.at },
    ...(e.content ? { content: e.content, hasContent: true } : {}),
  };
}

/** Every photo and recording that a state still refers to. */
export function mediaIds(s: Data): Set<string> {
  return new Set([
    ...s.memories.flatMap((m) => [...m.photos.map((p) => p.id), m.voice]),
    ...Object.values(s.awards).flatMap((a) => Object.values(a).flatMap((r) => r.nominees.map((n) => n.photo))),
    ...s.destinations.map((d) => d.photo),
    s.shots.zahra?.photo, s.shots.ananda?.photo,
  ].filter((x): x is string => !!x));
}

export async function openEnvelope(file: Blob): Promise<Envelope> {
  const e = parseEnvelope(await file.text());
  for (const [key, url] of Object.entries(e.media)) {
    const blob = await (await fetch(url)).blob();
    const [kind, mediaId] = [key[0], key.slice(2)];
    if (kind === "p") await savePhoto(blob, mediaId);
    else await saveVoice(blob, mediaId);
  }
  const before = useStore.getState();
  const old = mediaIds(before);
  before.patch(mergeEnvelope(before, e));
  const kept = mediaIds(useStore.getState());
  for (const gone of old) if (!kept.has(gone)) await deleteMedia(gone);
  return e;
}

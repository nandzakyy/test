import { create } from "zustand";
import { persist } from "zustand/middleware";
import { activeMissions, EMPTY_CONTENT, EMPTY_DRAFT, type Draft } from "./content";
import type { AwardResult, Content, Destination, FutureShot, Memory, MissionId, Person, Surprise } from "./types";

export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(36).padStart(2, "0")).join("");

type ByPerson<T> = Record<Person, T>;

export interface Data {
  role: Person;
  sound: boolean;
  content: Content;
  hasContent: boolean;
  draft: Draft;
  accepted: number | null;
  missionCode: string;
  recovered: Partial<Record<MissionId, number>>;
  memories: Memory[];
  awards: ByPerson<Record<string, AwardResult>>;
  agreed: Record<string, boolean>;
  destinations: Destination[];
  surprise: ByPerson<Surprise | null>;
  itinerary: string[];
  shots: ByPerson<FutureShot | null>;
  postcards: ByPerson<string>;
  wishes: ByPerson<Record<string, string>>;
  discoveries: string[];
  finaleOpened: number | null;
  receivedFrom: Partial<Record<Person, number>>;
}

export const initialData: Data = {
  role: "zahra",
  sound: true,
  content: EMPTY_CONTENT,
  hasContent: false,
  draft: EMPTY_DRAFT,
  accepted: null,
  missionCode: "",
  recovered: {},
  memories: [],
  awards: { zahra: {}, ananda: {} },
  agreed: {},
  destinations: [],
  surprise: { zahra: null, ananda: null },
  itinerary: [],
  shots: { zahra: null, ananda: null },
  postcards: { zahra: "", ananda: "" },
  wishes: { zahra: {}, ananda: {} },
  discoveries: [],
  finaleOpened: null,
  receivedFrom: {},
};

interface Actions {
  patch: (p: Partial<Data>) => void;
  recover: (id: MissionId) => void;
  discover: (id: string) => void;
  putMemory: (m: Memory) => void;
  removeMemory: (id: string) => void;
  putAward: (cat: string, r: AwardResult | null) => void;
  putDestination: (d: Destination) => void;
  removeDestination: (id: string) => void;
}

const upsert = <T extends { id: string }>(xs: T[], x: T) =>
  xs.some((y) => y.id === x.id) ? xs.map((y) => (y.id === x.id ? x : y)) : [...xs, x];

export const useStore = create<Data & Actions>()(
  persist(
    (set) => ({
      ...initialData,
      patch: (p) => set(p),
      recover: (id) => set((s) => ({ recovered: { ...s.recovered, [id]: s.recovered[id] ?? Date.now() } })),
      discover: (id) => set((s) => (s.discoveries.includes(id) ? s : { discoveries: [...s.discoveries, id] })),
      putMemory: (m) => set((s) => ({ memories: upsert(s.memories, m) })),
      removeMemory: (id) => set((s) => ({ memories: s.memories.filter((m) => m.id !== id) })),
      putAward: (cat, r) =>
        set((s) => {
          const mine = { ...s.awards[s.role] };
          if (r) mine[cat] = r;
          else delete mine[cat];
          return { awards: { ...s.awards, [s.role]: mine } };
        }),
      putDestination: (d) => set((s) => ({ destinations: upsert(s.destinations, d) })),
      removeDestination: (id) =>
        set((s) => ({
          destinations: s.destinations.filter((d) => d.id !== id),
          itinerary: s.itinerary.filter((i) => i !== id),
        })),
    }),
    { name: "misi-terakhir-2026", version: 1 },
  ),
);

export type ChapterId = "missions" | "archive" | "awards" | "surabaya" | "finale";

export interface Chapter {
  id: ChapterId;
  open: boolean;
  done: boolean;
  /** What to do here, or what opens it. */
  note: string;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export { plural };

/** One place decides what is open, so every page agrees. */
export function chapters(s: Data, now: number, unlockAt: number): Chapter[] {
  const free = s.role === "ananda" || s.finaleOpened !== null || now >= unlockAt;
  const active = activeMissions(s.content);
  const got = active.filter((m) => s.recovered[m]).length;
  const need = Math.min(2, active.length);
  const memories = s.memories.filter((m) => m.by === s.role && m.source === "archive").length;
  const awards = Object.keys(s.awards[s.role]).length;
  const places = s.destinations.filter((d) => d.by === s.role).length;

  const archive = free || got >= need;
  const ceremony = free || (archive && memories >= 1);
  const surabaya = free || (ceremony && awards >= 3);
  const finale = free || (surabaya && places >= 1);
  return [
    { id: "missions", open: true, done: got === active.length, note: `${got} of ${plural(active.length, "memory", "memories")} recovered` },
    { id: "archive", open: archive, done: memories >= 1, note: archive ? (memories ? `${plural(memories, "memory", "memories")} developed` : "Waiting for your first memory") : `Recover ${plural(need - got, "more memory", "more memories")} to open` },
    { id: "awards", open: ceremony, done: awards >= 3, note: ceremony ? (awards ? `${plural(awards, "award")} presented` : "The jury is you") : "Add one memory to the archive to open" },
    { id: "surabaya", open: surabaya, done: places >= 1, note: surabaya ? (places ? `${plural(places, "place")} on your map` : "Pick our first stop") : `Present ${plural(Math.max(1, 3 - awards), "more award")} to open` },
    { id: "finale", open: finale, done: s.finaleOpened !== null, note: finale ? (s.finaleOpened ? "The page has been torn" : "One page is left") : "Pin one place in Surabaya, or wait for midnight" },
  ];
}

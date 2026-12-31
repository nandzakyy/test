import { describe, expect, it, vi } from "vitest";
import { hashAnswer, isCorrect, isTwinCode, twinCode } from "@/lib/answers";
import { activeMissions, cleanPhone, cleanSpotify, decodeContent, EMPTY_CONTENT, EMPTY_DRAFT, encodeContent, parseContent, sealDraft } from "@/lib/content";
import { distanceKm, mapsUrl, parseCoords, parseMapsUrl, suggestOrder } from "@/lib/maps";
import { chapters, initialData, type Data } from "@/lib/store";
import { mergeEnvelope, parseEnvelope } from "@/lib/envelope";
import { buildLetter } from "@/lib/letter";
import { countdown, leaf, UNLOCK_AT } from "@/lib/time";
import { CATEGORIES, nextCategory, SHORT_PROGRAMME } from "@/data/awards";
import { GET } from "@/app/api/resolve-map/route";
import type { Destination, Memory } from "@/lib/types";

const dest = (p: Partial<Destination>): Destination => ({
  id: "d", by: "zahra", wantedBy: ["zahra"], name: "X", lat: null, lng: null, mapsUrl: "", category: "cafe",
  why: "", plan: "", priority: 2, status: "wish", at: 0, ...p,
});
const memory = (p: Partial<Memory> = {}): Memory => ({
  id: "m", by: "zahra", promptId: "x", title: "T", text: "t", photos: [], favourite: false, source: "archive", at: 0, ...p,
});

describe("answers", () => {
  it("ignores case, spacing and punctuation", async () => {
    const h = [await hashAnswer("Kopi Tuku")];
    expect(await isCorrect("  kopi-tuku! ", h)).toBe(true);
    expect(await isCorrect("kopi", h)).toBe(false);
    expect(await isCorrect("!!", [await hashAnswer("")])).toBe(false);
  });
  it("accepts a live code for a minute either side only", () => {
    const t = 1_800_000_000_000;
    const code = twinCode("s", t);
    expect(code).toMatch(/^\d{4}$/);
    expect(isTwinCode(code, "s", t + 60_000)).toBe(true);
    expect(isTwinCode(code, "s", t + 180_000)).toBe(false);
    expect(isTwinCode(code, "other", t)).toBe(false);
  });
});

describe("invite link", () => {
  it("round-trips without exposing plain answers or the letter body", async () => {
    const content = await sealDraft({
      ...EMPTY_DRAFT, whatsapp: "0812 3456 7890", letterBody: "PRIVATE",
      missions: { ...EMPTY_DRAFT.missions, message: { answers: "rahasia, secret", question: "", hint: "h", reward: "é “r”" } },
    });
    expect(content.whatsapp).toBe("6281234567890");
    expect(JSON.stringify(content)).not.toMatch(/rahasia|PRIVATE/);
    const back = await decodeContent(await encodeContent(content));
    expect(back).toEqual(content);
    expect(await isCorrect("Secret", back.missions.message.answers)).toBe(true);
  });
  it("rejects unsafe values", () => {
    expect(cleanSpotify("javascript:alert(1)")).toBe("");
    expect(cleanSpotify("https://open.spotify.com.evil.com/x")).toBe("");
    expect(cleanSpotify("https://open.spotify.com/playlist/1")).toContain("/playlist/1");
    expect(cleanPhone("+62 812-3456-789")).toBe("628123456789");
    expect(cleanPhone("12")).toBe("");
    expect(parseContent({ lat: 900, missions: null, perspectives: "x" })).toMatchObject({ lat: null, perspectives: [] });
  });
  it("leaves out missions that were not filled in", () => {
    expect(activeMissions(EMPTY_CONTENT)).toEqual(["gallery"]);
    const full = { answers: ["a"], question: "q", hint: "", reward: "" };
    expect(activeMissions({ ...EMPTY_CONTENT, whatsapp: "628", spotify: "s", lat: 0, lng: 0, subject: "s",
      missions: { message: full, soundtrack: full, location: full, letter: full } })).toHaveLength(5);
  });
});

describe("maps", () => {
  it("reads coordinates and links", () => {
    expect(parseCoords("-7.2575, 112.7521")).toEqual({ lat: -7.2575, lng: 112.7521 });
    expect(parseCoords("Tunjungan")).toBeNull();
    expect(parseCoords("99, 300")).toBeNull();
    const u = mapsUrl("Look: https://www.google.com/maps/place/Tugu+Pahlawan/@-7.2,112.7,17z/data=!3m1!4b1!3d-7.2458!4d112.7378")!;
    expect(parseMapsUrl(u)).toEqual({ point: { lat: -7.2458, lng: 112.7378 }, name: "Tugu Pahlawan" });
    expect(parseMapsUrl(mapsUrl("https://maps.google.com/?q=-7.1,112.6")!).point).toEqual({ lat: -7.1, lng: 112.6 });
  });
  it("only accepts Google Maps hosts", () => {
    for (const bad of ["https://google.com.evil.com/maps", "https://evil.com", "https://169.254.169.254/", "https://goo.gl/abc", "https://maps.app.goo.gl:8080/x", "https://a@maps.app.goo.gl/x"]) {
      expect(mapsUrl(bad)).toBeNull();
    }
  });
  it("orders stops by distance, with night stops last", () => {
    const a = dest({ id: "a", lat: -7.20, lng: 112.70 });
    const b = dest({ id: "b", lat: -7.30, lng: 112.70 });
    const c = dest({ id: "c", lat: -7.25, lng: 112.70 });
    expect(suggestOrder([a, b, c]).map((d) => d.id)[1]).toBe("c");
    expect(suggestOrder([{ ...a, category: "night" }, b, c]).at(-1)!.id).toBe("a");
    expect(distanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111.2, 0);
  });
  it("follows a short link but never leaves Google Maps", async () => {
    const call = (u: string) => GET(new Request(`https://x.test/api/resolve-map?url=${encodeURIComponent(u)}`));
    const hop = (to: string) => vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 302, headers: { location: to } })));
    hop("https://www.google.com/maps/place/A/data=!3d-7.1!4d112.5");
    expect(await (await call("https://maps.app.goo.gl/abc")).json()).toEqual({ point: { lat: -7.1, lng: 112.5 }, name: "A" });
    hop("http://169.254.169.254/latest");
    expect((await call("https://maps.app.goo.gl/abc")).status).toBe(422);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect((await call("https://evil.com")).status).toBe(400);
    vi.unstubAllGlobals();
  });
});

describe("progression", () => {
  const before = UNLOCK_AT - 1000;
  const open = (s: Data, now = before) => chapters(s, now, UNLOCK_AT).filter((c) => c.open).map((c) => c.id);
  it("opens one chapter at a time", () => {
    const s: Data = { ...initialData };
    expect(open(s)).toEqual(["missions"]);
    s.recovered = { gallery: 1 };
    expect(open(s)).toEqual(["missions", "archive"]);
    s.memories = [memory({ source: "mission" })];
    expect(open(s)).toEqual(["missions", "archive"]);
    s.memories = [memory()];
    expect(open(s)).toHaveLength(3);
    const r = { nominees: [], winner: "", why: "", at: 0 };
    s.awards = { ananda: {}, zahra: { a: r, b: r, c: r } };
    expect(open(s)).toHaveLength(4);
    s.destinations = [dest({})];
    expect(open(s)).toHaveLength(5);
  });
  it("opens everything at midnight in Jakarta", () => {
    expect(new Date(UNLOCK_AT).toISOString()).toBe("2026-12-31T17:00:00.000Z");
    expect(open(initialData, UNLOCK_AT)).toHaveLength(5);
  });
  it("counts down and prints the right leaf", () => {
    expect(countdown(3_661_000)).toEqual({ d: 0, h: 1, m: 1, s: 1 });
    expect(leaf(2026, 12, 31)).toMatchObject({ weekday: "Kamis", pasaran: "Pahing", red: false });
    expect(leaf(2027, 1, 1)).toMatchObject({ weekday: "Jumat", pasaran: "Pon", red: true });
    expect(leaf(1945, 8, 17)).toMatchObject({ weekday: "Jumat", pasaran: "Legi" });
  });
});

describe("envelopes", () => {
  const base = { kind: "misi-terakhir-envelope", from: "ananda", at: 5 };
  it("refuses other files", () => {
    expect(() => parseEnvelope("hello")).toThrow(/isn't an envelope/);
    expect(() => parseEnvelope('{"kind":"x"}')).toThrow(/isn't an envelope/);
  });
  it("drops unsafe fields and cannot speak for the other person", () => {
    const e = parseEnvelope(JSON.stringify({ ...base,
      destinations: [{ id: "d1", by: "zahra", name: "A", mapsUrl: "javascript:alert(1)", wantedBy: ["zahra"] }],
      memories: [{ id: "m1", by: "zahra", text: "hi" }],
      media: { "p:ok": "data:image/jpeg;base64,AA", "p:bad": "https://evil.com", "x:y": "data:image/jpeg;base64,AA" } }));
    expect(e.destinations[0]).toMatchObject({ by: "ananda", wantedBy: ["ananda"], mapsUrl: "" });
    expect(e.memories[0].by).toBe("ananda");
    expect(Object.keys(e.media)).toEqual(["p:ok"]);
  });
  it("replaces only the sender's side and keeps shared wishes", () => {
    const mine = dest({ id: "z1" });
    const old = dest({ id: "a1", by: "ananda", wantedBy: ["ananda", "zahra"] });
    const s: Data = { ...initialData, memories: [memory(), memory({ id: "old", by: "ananda" })], destinations: [mine, old] };
    const e = parseEnvelope(JSON.stringify({ ...base, alsoWants: ["z1"], destinations: [{ id: "a1", name: "B" }], memories: [{ id: "new" }] }));
    const next = { ...s, ...mergeEnvelope(s, e) };
    expect(next.memories.map((m) => m.id)).toEqual(["m", "new"]);
    expect(next.destinations.find((d) => d.id === "z1")!.wantedBy).toEqual(["zahra", "ananda"]);
    expect(next.destinations.find((d) => d.id === "a1")!.wantedBy.sort()).toEqual(["ananda", "zahra"]);
  });
});

describe("awards and letter", () => {
  it("covers the brief, with unique ids", () => {
    expect(CATEGORIES).toHaveLength(9 + 10 + 8 + 10 + 10 + 10 + 8 + 4);
    expect(new Set(CATEGORIES.map((c) => c.id)).size).toBe(CATEGORIES.length);
  });
  it("offers the short programme first, then hidden awards last", () => {
    const done: Record<string, unknown> = {};
    for (const id of SHORT_PROGRAMME) {
      expect(nextCategory(done)!.id).toBe(id);
      done[id] = 1;
    }
    for (const c of CATEGORIES) if (c.act !== "hidden") done[c.id] = 1;
    expect(nextCategory(done)!.act).toBe("hidden");
    for (const c of CATEGORIES) done[c.id] = 1;
    expect(nextCategory(done)).toBeUndefined();
  });
  it("quotes only what she chose", () => {
    expect(buildLetter(initialData).join(" ")).not.toContain("“undefined”");
    const s: Data = { ...initialData, awards: { ananda: {}, zahra: { "best-food": { nominees: [{ id: "n", title: "Soto" }], winner: "n", why: "", at: 0 } } } };
    expect(buildLetter(s).join(" ")).toContain("“Soto”");
    expect(buildLetter({ ...s, content: { ...EMPTY_CONTENT, finalLetter: "Dear Z\n\nMine" } })).toHaveLength(3);
  });
});

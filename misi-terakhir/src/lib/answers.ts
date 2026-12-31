/** "Kopi  Tuku!" and "kopi tuku" should both be right. */
export function normalise(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

export async function hashAnswer(s: string): Promise<string> {
  const data = new TextEncoder().encode(`misi:${normalise(s)}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 24);
}

export async function isCorrect(input: string, hashes: string[]): Promise<boolean> {
  return normalise(input) !== "" && hashes.includes(await hashAnswer(input));
}

const WINDOW = 60_000;

function fnv(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
}

/** Four digits that both phones can work out from the clock, with no server. */
export function twinCode(seed: string, now: number, offset = 0): string {
  const w = Math.floor(now / WINDOW) + offset;
  return String(fnv(`${seed}|${w}`) % 10000).padStart(4, "0");
}

/** One minute of slack each way: phone clocks drift and people read slowly. */
export function isTwinCode(input: string, seed: string, now: number): boolean {
  const digits = input.replace(/\D/g, "");
  return digits.length === 4 && [-1, 0, 1].some((o) => twinCode(seed, now, o) === digits);
}

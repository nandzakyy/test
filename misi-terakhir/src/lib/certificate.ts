import { ACTS, actOf, byId, CATEGORIES, type ActId, type Category } from "@/data/awards";
import { readMedia } from "./photos";
import { plural, type Data } from "./store";
import { NAMES, type AwardResult, type Person } from "./types";

export const W = 1080;
export const H = 1440;

export const ACT_COLORS: Record<ActId, { bg: string; fg: string; accent: string }> = {
  places: { bg: "#d5e6dc", fg: "#123a33", accent: "#c42f2a" },
  food: { bg: "#f7c948", fg: "#3a1410", accent: "#b3261e" },
  screen: { bg: "#1c2450", fg: "#f3ecff", accent: "#ff8f6b" },
  chaos: { bg: "#ff7ab0", fg: "#2b0a3d", accent: "#2f35c9" },
  heart: { bg: "#4a0f22", fg: "#ffe3da", accent: "#f2a58e" },
  personal: { bg: "#c9d3f2", fg: "#1b2559", accent: "#a3305f" },
  special: { bg: "#c39a4a", fg: "#2b1a05", accent: "#5a1020" },
  hidden: { bg: "#e9ebe6", fg: "#17233b", accent: "#d3202e" },
};

async function families() {
  await document.fonts.ready;
  const css = getComputedStyle(document.documentElement);
  return { display: css.getPropertyValue("--font-display-face") || "serif", body: css.getPropertyValue("--font-body-face") || "sans-serif" };
}

/** Draws wrapped text, shrinking it until it fits. Returns the y below it. */
function text(
  c: CanvasRenderingContext2D, value: string,
  o: { x: number; y: number; w: number; size: number; min?: number; lines: number; font: string; color: string; lh?: number; weight?: number },
): number {
  let size = o.size;
  let rows: string[] = [];
  for (; ; size -= 4) {
    c.font = `${o.weight ?? 400} ${size}px ${o.font}`;
    rows = [];
    let row = "";
    for (const word of value.split(/\s+/)) {
      const next = row ? `${row} ${word}` : word;
      if (c.measureText(next).width > o.w && row) {
        rows.push(row);
        row = word;
      } else row = next;
    }
    if (row) rows.push(row);
    const fits = rows.length <= o.lines && rows.every((r) => c.measureText(r).width <= o.w);
    if (fits || size <= (o.min ?? 24)) break;
  }
  if (rows.length > o.lines) {
    rows = rows.slice(0, o.lines);
    rows[o.lines - 1] += "…";
  }
  c.fillStyle = o.color;
  c.textBaseline = "top";
  const lh = size * (o.lh ?? 1.12);
  rows.forEach((r, i) => c.fillText(r, o.x, o.y + i * lh));
  return o.y + rows.length * lh;
}

function canvas(bg: string) {
  const el = document.createElement("canvas");
  el.width = W;
  el.height = H;
  const c = el.getContext("2d")!;
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  return { el, c };
}

async function cover(c: CanvasRenderingContext2D, photo: string | undefined, x: number, y: number, w: number, h: number) {
  const blob = photo ? await readMedia("p", photo) : undefined;
  if (!blob) return false;
  const img = await createImageBitmap(blob);
  const k = Math.max(w / img.width, h / img.height);
  const sw = w / k;
  const sh = h / k;
  c.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  img.close();
  return true;
}

export async function drawCertificate(cat: Category, r: AwardResult, judge: Person): Promise<HTMLCanvasElement> {
  const f = await families();
  const col = ACT_COLORS[cat.act];
  const { el, c } = canvas(col.bg);
  const win = r.nominees.find((n) => n.id === r.winner)!;
  const hasPhoto = await cover(c, win.photo, 0, 0, W, 800);
  if (!hasPhoto) {
    c.fillStyle = col.fg;
    c.fillRect(0, 0, W, 800);
    text(c, win.title || "Winner", { x: 80, y: 200, w: W - 160, size: 190, min: 60, lines: 4, font: f.display, color: col.bg, lh: 1 });
  }
  let y = text(c, cat.name, { x: 80, y: 850, w: W - 160, size: 46, lines: 2, font: f.body, color: col.accent, weight: 700 });
  if (hasPhoto) y = text(c, win.title || "Untitled", { x: 80, y: y + 12, w: W - 160, size: 110, min: 44, lines: 3, font: f.display, color: col.fg, lh: 1.02 });
  if (r.why) y = text(c, r.why, { x: 80, y: y + 24, w: W - 160, size: 36, min: 26, lines: y > 1120 ? 3 : 5, font: f.body, color: col.fg, lh: 1.4 });
  const rest = r.nominees.filter((n) => n.id !== r.winner && n.title);
  if (rest.length && y < 1270) {
    text(c, `Also nominated: ${rest.map((n) => n.title).join(", ")}`, { x: 80, y: y + 22, w: W - 160, size: 27, min: 24, lines: 2, font: f.body, color: col.fg, lh: 1.35 });
  }
  text(c, `Misi Terakhir 2026. Judged by ${NAMES[judge]}.`, { x: 80, y: H - 78, w: W - 160, size: 28, lines: 1, font: f.body, color: col.fg, weight: 600 });
  return el;
}

const toBlob = (el: HTMLCanvasElement) =>
  new Promise<Blob>((ok, no) => el.toBlob((b) => (b ? ok(b) : no(new Error("Could not draw the certificate"))), "image/jpeg", 0.9));

export const certificateImage = async (cat: Category, r: AwardResult, judge: Person) => toBlob(await drawCertificate(cat, r, judge));

export interface Stats {
  presented: number;
  nominated: number;
  photos: number;
  busiest: string;
  hardest: string;
  matches: number;
  compared: number;
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
export const winnerOf = (r?: AwardResult) => r?.nominees.find((n) => n.id === r.winner);

/** The same winner if the titles match, or if someone ruled that they do. */
export function sameWinner(s: Pick<Data, "awards" | "agreed">, id: string): boolean {
  const a = winnerOf(s.awards.zahra[id])?.title ?? "";
  const b = winnerOf(s.awards.ananda[id])?.title ?? "";
  return s.agreed[id] ?? (norm(a) !== "" && norm(a) === norm(b));
}

export function awardStats(s: Pick<Data, "awards" | "agreed">, who: Person): Stats {
  const rows = Object.entries(s.awards[who]).filter(([id]) => byId.has(id));
  const nominees = rows.flatMap(([, r]) => r.nominees);
  const perAct = ACTS.map((a) => ({ a, n: rows.filter(([id]) => byId.get(id)!.act === a.id).length }));
  const top = perAct.reduce((x, y) => (y.n > x.n ? y : x));
  const tough = rows.reduce<[string, AwardResult] | undefined>((x, y) => (!x || y[1].nominees.length > x[1].nominees.length ? y : x), undefined);
  const both = CATEGORIES.filter((c) => s.awards.zahra[c.id] && s.awards.ananda[c.id]);
  return {
    presented: rows.length,
    nominated: nominees.length,
    photos: nominees.filter((n) => n.photo).length,
    busiest: top.n > 1 && perAct.filter((x) => x.n === top.n).length === 1 ? top.a.title : "",
    hardest: tough && tough[1].nominees.length > 1 ? byId.get(tough[0])!.name : "",
    compared: both.length,
    matches: both.filter((c) => sameWinner(s, c.id)).length,
  };
}

/** One page per award, both juries, drawn on this device. */
export async function hallOfFamePdf(s: Data, onPage: (done: number, total: number) => void): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const f = await families();
  const pages = (["zahra", "ananda"] as const).flatMap((who) =>
    CATEGORIES.filter((c) => s.awards[who][c.id]).map((c) => ({ who, c, r: s.awards[who][c.id] })),
  );
  const pdf = new jsPDF({ unit: "px", format: [W / 2, H / 2], hotfixes: ["px_scaling"], compress: true });
  const add = (el: HTMLCanvasElement) => pdf.addImage(el.toDataURL("image/jpeg", 0.85), "JPEG", 0, 0, W / 2, H / 2);

  const front = canvas("#57101f");
  text(front.c, "Our 2026 Hall of Fame", { x: 80, y: 200, w: W - 160, size: 210, lines: 4, font: f.display, color: "#f6ddd3", lh: 0.96 });
  text(front.c, "Zahra and Ananda", { x: 80, y: H - 190, w: W - 160, size: 50, lines: 1, font: f.body, color: "#e0b963", weight: 600 });
  add(front.el);

  const st = awardStats(s, s.role);
  const sum = canvas("#f6ddd3");
  const lines = [
    `${plural(st.presented, "award")} presented`,
    `${plural(st.nominated, "nominee")} considered`,
    st.busiest && `Busiest act: ${st.busiest}`,
    st.hardest && `Hardest to judge: ${st.hardest}`,
    st.compared && `Agreed on ${st.matches} of ${st.compared} shared categories`,
  ].filter((x): x is string => !!x);
  let y = 160;
  for (const l of lines) y = text(sum.c, l, { x: 80, y, w: W - 160, size: 84, min: 44, lines: 3, font: f.display, color: "#57101f", lh: 1.05 }) + 56;
  pdf.addPage();
  add(sum.el);

  for (const [i, p] of pages.entries()) {
    pdf.addPage();
    add(await drawCertificate(p.c, p.r, p.who));
    onPage(i + 1, pages.length);
    await new Promise((r) => setTimeout(r));
  }
  return pdf.output("blob");
}

export { actOf };

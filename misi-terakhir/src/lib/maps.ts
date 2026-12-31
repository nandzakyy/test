import type { Destination } from "./types";

export interface LatLng { lat: number; lng: number }
export const SURABAYA: LatLng = { lat: -7.2575, lng: 112.7521 };

function valid(lat: string, lng: string): LatLng | null {
  const p = { lat: Number(lat), lng: Number(lng) };
  return Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 ? p : null;
}

const N = "(-?\\d{1,3}(?:\\.\\d+)?)";

/** Reads "-7.25, 112.75" as typed or copied from Google Maps. */
export function parseCoords(s: string): LatLng | null {
  const m = s.trim().match(new RegExp(`^\\(?${N}\\s*[,;\\s]\\s*${N}\\)?$`));
  return m ? valid(m[1], m[2]) : null;
}

const MAPS_HOSTS = /^(maps\.app\.goo\.gl|goo\.gl|maps\.google\.[a-z.]+|(www\.)?google\.(com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2}))$/;

export function mapsUrl(s: string): URL | null {
  const m = s.match(/https?:\/\/\S+/);
  if (!m) return null;
  try {
    const u = new URL(m[0]);
    if (u.protocol === "http:") u.protocol = "https:";
    if (u.port || u.username || u.password || !MAPS_HOSTS.test(u.hostname)) return null;
    if (u.hostname === "goo.gl" && !u.pathname.startsWith("/maps")) return null;
    return u;
  } catch {
    return null;
  }
}

export const isShortLink = (u: URL) => u.hostname.endsWith("goo.gl");

/** Pulls the point and name out of a full Google Maps link. */
export function parseMapsUrl(u: URL): { point: LatLng | null; name: string } {
  let href = u.href;
  try {
    href = decodeURIComponent(u.href);
  } catch {
    // A stray % in the link: the undecoded form still holds the numbers.
  }
  // !3d/!4d is the place itself. @lat,lng is only where the camera was.
  const pin = href.match(new RegExp(`!3d${N}!4d${N}`));
  const camera = href.match(new RegExp(`@${N},${N}`));
  const q = u.searchParams.get("query") ?? u.searchParams.get("q") ?? u.searchParams.get("ll") ?? "";
  const place = u.pathname.match(/\/place\/([^/@]+)/);
  let name = "";
  if (place) {
    try {
      name = decodeURIComponent(place[1].replace(/\+/g, " "));
    } catch {
      name = "";
    }
  } else if (q && !parseCoords(q)) {
    name = q;
  }
  const point = pin ? valid(pin[1], pin[2]) : (parseCoords(q) ?? (camera ? valid(camera[1], camera[2]) : null));
  return { point, name: parseCoords(name) ? "" : name };
}

export const openInMaps = (d: Pick<Destination, "name" | "lat" | "lng" | "mapsUrl">) =>
  d.mapsUrl ||
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    d.lat !== null && d.lng !== null ? `${d.lat},${d.lng}` : `${d.name} Surabaya`,
  )}`;

export function directionsUrl(stops: Destination[]): string {
  const at = (d: Destination) => (d.lat !== null && d.lng !== null ? `${d.lat},${d.lng}` : `${d.name}, Surabaya`);
  const q = new URLSearchParams({ api: "1", destination: at(stops[stops.length - 1]), travelmode: "driving" });
  if (stops.length > 1) q.set("origin", at(stops[0]));
  if (stops.length > 2) q.set("waypoints", stops.slice(1, -1).map(at).join("|"));
  return `https://www.google.com/maps/dir/?${q}`;
}

export function distanceKm(a: LatLng, b: LatLng): number {
  const r = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

const point = (d: Destination): LatLng | null => (d.lat !== null && d.lng !== null ? { lat: d.lat, lng: d.lng } : null);

export function routeKm(stops: Destination[]): number {
  let km = 0;
  for (let i = 1; i < stops.length; i++) {
    const a = point(stops[i - 1]);
    const b = point(stops[i]);
    if (a && b) km += distanceKm(a, b);
  }
  return km;
}

const permutations = <T,>(xs: T[]): T[][] =>
  xs.length < 2 ? [xs] : xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));

/** Shortest order as the crow flies, with sunset and night stops kept for last. */
export function suggestOrder(stops: Destination[]): Destination[] {
  const late = (d: Destination) => d.category === "night";
  const options = permutations(stops.filter((d) => !late(d))).flatMap((day) =>
    permutations(stops.filter(late)).map((night) => [...day, ...night]),
  );
  return options.reduce((best, o) => (routeKm(o) < routeKm(best) - 1e-9 ? o : best), options[0]);
}

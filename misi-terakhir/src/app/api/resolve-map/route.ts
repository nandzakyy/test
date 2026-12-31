import { isShortLink, mapsUrl, parseMapsUrl } from "@/lib/maps";

/**
 * Phones share maps.app.goo.gl links, which hide the coordinates behind a
 * redirect that a browser may not read. This follows it, only between Google
 * Maps hosts, and stores nothing.
 */
export async function GET(request: Request) {
  let url = mapsUrl(new URL(request.url).searchParams.get("url")?.slice(0, 2000) ?? "");
  if (!url) return Response.json({ error: "Not a Google Maps link" }, { status: 400 });
  try {
    for (let hop = 0; hop < 5 && isShortLink(url); hop++) {
      const res: Response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(6000) });
      const next: string | null = res.headers.get("location");
      const target: URL | null = next ? mapsUrl(new URL(next, url).href) : null;
      if (!target) break;
      url = target;
    }
  } catch {
    return Response.json({ error: "Google Maps did not answer" }, { status: 502 });
  }
  if (isShortLink(url)) return Response.json({ error: "The link did not lead to a place" }, { status: 422 });
  return Response.json(parseMapsUrl(url));
}

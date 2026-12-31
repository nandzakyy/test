"use client";
import { useState } from "react";
import { Link2, Search } from "lucide-react";
import { DEST_CATEGORIES } from "@/data/prompts";
import { isShortLink, mapsUrl, parseCoords, parseMapsUrl, type LatLng } from "@/lib/maps";
import { deleteMedia } from "@/lib/photos";
import { sfx } from "@/lib/sound";
import { newId, useStore } from "@/lib/store";
import type { DestCategory, Destination } from "@/lib/types";
import { Photo, PhotoPicker, RemoveButton } from "./photo";
import { SurabayaMap } from "./SurabayaMap";
import { Choices, Field, Sheet } from "./ui";

interface Hit { name: string; detail: string; lat: number; lng: number }

const NONE: Destination[] = [];

export function DestinationForm({ existing, start, onClose }: { existing?: Destination; start?: LatLng | null; onClose: () => void }) {
  const { role, putDestination, removeDestination } = useStore();
  const [find, setFind] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState(existing?.name ?? "");
  const [point, setPoint] = useState<LatLng | null>(existing && existing.lat !== null && existing.lng !== null ? { lat: existing.lat, lng: existing.lng } : (start ?? null));
  const [link, setLink] = useState(existing?.mapsUrl ?? "");
  const [category, setCategory] = useState<DestCategory | "">(existing?.category ?? "");
  const [priority, setPriority] = useState<"1" | "2" | "3">(existing ? (String(existing.priority) as "1") : "2");
  const [why, setWhy] = useState(existing?.why ?? "");
  const [plan, setPlan] = useState(existing?.plan ?? "");
  const [photo, setPhoto] = useState(existing?.photo);
  const [confirm, setConfirm] = useState(false);

  async function look(e: React.FormEvent) {
    e.preventDefault();
    const q = find.trim();
    if (!q || busy) return;
    setHits([]);
    const typed = parseCoords(q);
    if (typed) {
      setPoint(typed);
      setStatus("Pin placed at those coordinates. Give it a name below.");
      return;
    }
    setBusy(true);
    setStatus("Looking…");
    try {
      const u = mapsUrl(q);
      if (u) {
        let r = parseMapsUrl(u);
        if (isShortLink(u)) {
          const res = await fetch(`/api/resolve-map?url=${encodeURIComponent(u.href)}`);
          if (!res.ok) throw new Error();
          r = await res.json();
        }
        setLink(u.href);
        if (r.name) setName(r.name);
        if (r.point) setPoint(r.point);
        setStatus(r.point ? "Found it. Check the pin on the map." : "The link is saved, but it has no exact point. Tap the map to place the pin.");
      } else if (/^https?:/.test(q)) {
        setStatus("That link isn't from Google Maps. Use Share in Google Maps, then copy the link.");
      } else {
        const p = new URLSearchParams({ format: "jsonv2", limit: "5", countrycodes: "id", viewbox: "112.55,-7.15,112.90,-7.40", q });
        const res = await fetch(`https://nominatim.openstreetmap.org/search?${p}`);
        if (!res.ok) throw new Error();
        const rows: { display_name: string; name?: string; lat: string; lon: string }[] = await res.json();
        setHits(rows.map((r) => ({ name: r.name || r.display_name.split(",")[0], detail: r.display_name, lat: Number(r.lat), lng: Number(r.lon) })));
        setStatus(rows.length ? "" : "No match. Paste a Google Maps link, or tap the map to place the pin.");
      }
    } catch {
      setStatus("The search isn't answering. Tap the map to place the pin, or enter coordinates like -7.2575, 112.7521.");
    }
    setBusy(false);
  }

  function save() {
    if (existing?.photo && existing.photo !== photo) void deleteMedia(existing.photo);
    putDestination({
      id: existing?.id ?? newId(), by: existing?.by ?? role, wantedBy: existing?.wantedBy ?? [role],
      name: name.trim(), lat: point?.lat ?? null, lng: point?.lng ?? null, mapsUrl: link, category: category || "random",
      why: why.trim(), plan: plan.trim(), priority: Number(priority) as 1 | 2 | 3, photo, status: existing?.status ?? "wish", at: existing?.at ?? Date.now(),
    });
    sfx.right();
    onClose();
  }

  return (
    <Sheet title={existing ? "Edit this place" : "A place I want to go with you"} onClose={onClose}>
      <div className="grid gap-5">
        <form onSubmit={look} className="grid gap-2">
          <Field label="Find a place" value={find} onChange={setFind} maxLength={2000} placeholder="Name, Google Maps link or coordinates" note="Searches by name go to OpenStreetMap. Short Google links are opened through this site's server and not stored." />
          <button className="btn btn-line justify-self-start" disabled={busy || !find.trim()}><Search size={18} aria-hidden /> {busy ? "Looking…" : "Search"}</button>
          <p role="status" className="empty:hidden">{status}</p>
          {hits.length > 0 && (
            <ul className="grid gap-2">
              {hits.map((h) => (
                <li key={`${h.lat},${h.lng}`}><button type="button" className="choice w-full" onClick={() => { setName(h.name); setPoint({ lat: h.lat, lng: h.lng }); setLink(""); setHits([]); setStatus("Pin placed."); }}>
                  <span className="block font-semibold">{h.name}</span><span className="block text-[0.9375rem]">{h.detail}</span>
                </button></li>
              ))}
            </ul>
          )}
        </form>
        <div className="[&_.map]:h-56">
          <SurabayaMap places={NONE} focus={point} onPick={setPoint} />
          <p className="mt-1.5 text-[0.9375rem] tabular-nums">{point ? `Pin at ${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}. Tap the map to move it.` : "Tap the map to place a pin."}</p>
        </div>
        {link && <p className="flex items-center gap-2"><Link2 size={18} aria-hidden /> Google Maps link saved <button className="btn btn-bare" onClick={() => setLink("")}>Remove</button></p>}
        <Field label="Name" value={name} onChange={setName} />
        <Choices label="What kind of place is it?" value={category} onChange={setCategory} options={Object.entries(DEST_CATEGORIES) as [DestCategory, string][]} />
        <Field area label="Why do you want to go there?" value={why} onChange={setWhy} />
        <Field area label="What do you want to do there?" value={plan} onChange={setPlan} />
        <Choices label="How much do you want it?" value={priority} onChange={setPriority} options={[["1", "Non-negotiable"], ["2", "I'd love to"], ["3", "If there's time"]]} />
        {photo ? (
          <div className="relative"><Photo id={photo} alt="Reference photo" className="max-h-64 w-full object-cover" /><RemoveButton label="Remove reference photo" onClick={() => { if (photo !== existing?.photo) void deleteMedia(photo); setPhoto(undefined); }} /></div>
        ) : <PhotoPicker line label="Add a reference photo" onPick={([id]) => setPhoto(id)} />}
        <button className="btn" disabled={!name.trim() || !category} onClick={save}>{existing ? "Save changes" : "Pin it"}</button>
        {(!name.trim() || !category) && <p>It needs a name and a kind.</p>}
        {existing && <button className="btn btn-bare" onClick={() => {
          if (!confirm) return setConfirm(true);
          void deleteMedia(existing.photo);
          removeDestination(existing.id);
          onClose();
        }}>{confirm ? "Tap again to remove it for good" : "Remove this place"}</button>}
      </div>
    </Sheet>
  );
}

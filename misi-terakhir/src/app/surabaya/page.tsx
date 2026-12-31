"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, MapPin, Navigation, Pencil, Plus } from "lucide-react";
import { DestinationForm } from "@/components/DestinationForm";
import { Guard } from "@/components/Guard";
import { Photo, PhotoPicker, RemoveButton } from "@/components/photo";
import { SurabayaMap } from "@/components/SurabayaMap";
import { Choices, Field, Room } from "@/components/ui";
import { DEST_CATEGORIES, SURPRISES } from "@/data/prompts";
import { directionsUrl, openInMaps, routeKm, suggestOrder, type LatLng } from "@/lib/maps";
import { deleteMedia } from "@/lib/photos";
import { sfx } from "@/lib/sound";
import { plural, useStore } from "@/lib/store";
import { NAMES, other, type Destination, type Person } from "@/lib/types";

type Filter = "all" | Person | "both" | "visited" | "revisit";

function Place({ d, n, onEdit }: { d: Destination; n: number; onEdit: () => void }) {
  const { role, putDestination } = useStore();
  const wanted = d.wantedBy.includes(role);
  const mine = d.by === role;
  return (
    <li id={`place-${d.id}`} className="scroll-mt-4 border-t-2 border-line pt-4">
      <div className="flex gap-4">
        {d.photo && <Photo thumb id={d.photo} alt={d.name} className="h-24 w-24 shrink-0 object-cover" />}
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-[1.7rem]">{n ? `${n}. ` : ""}{d.name}</h3>
          <p className="mt-1 text-soft">{DEST_CATEGORIES[d.category]}. {d.wantedBy.length > 1 ? "Both of you want this." : `${NAMES[d.wantedBy[0]]}'s wish.`}</p>
          {d.lat === null && <p className="text-soft">No pin yet. Edit it to place one on the map.</p>}
        </div>
        {mine && <button className="icon-btn shrink-0" aria-label={`Edit ${d.name}`} onClick={onEdit}><Pencil size={18} aria-hidden /></button>}
      </div>
      {d.why && <p className="mt-3">{d.why}</p>}
      {d.plan && <p className="mt-2">Plan: {d.plan}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-x-4">
        <a className="btn btn-bare" href={openInMaps(d)} target="_blank" rel="noopener noreferrer"><MapPin size={18} aria-hidden /> Open in Google Maps</a>
        {!mine && <button className="btn btn-bare" aria-pressed={wanted} onClick={() => { if (!wanted) sfx.right(); putDestination({ ...d, wantedBy: wanted ? d.wantedBy.filter((p) => p !== role) : [...d.wantedBy, role] }); }}>{wanted ? "I changed my mind" : "I want this too"}</button>}
        <label className="flex min-h-11 items-center gap-2">
          <span className="sr-only">Status of {d.name}</span>
          <select className="field !min-h-11 !w-auto !py-1" value={d.status} onChange={(e) => putDestination({ ...d, status: e.target.value as Destination["status"] })}>
            <option value="wish">Not visited yet</option><option value="visited">Visited</option><option value="revisit">Want to go back</option>
          </select>
        </label>
      </div>
    </li>
  );
}

function Itinerary() {
  const { destinations, itinerary, patch } = useStore();
  const stops = itinerary.flatMap((id) => destinations.find((d) => d.id === id) ?? []);
  const km = routeKm(stops);
  const unplaced = stops.some((d) => d.lat === null);
  const toggle = (id: string) => patch({ itinerary: itinerary.includes(id) ? itinerary.filter((x) => x !== id) : [...itinerary, id] });
  const move = (i: number, j: number) => patch({ itinerary: itinerary.map((x, k) => (k === i ? itinerary[j] : k === j ? itinerary[i] : x)) });
  return (
    <section className="mt-14">
      <h2 className="text-5xl">Our dream itinerary</h2>
      <p className="mt-3 mb-4">Choose your top three.</p>
      <div className="flex flex-wrap gap-2">
        {destinations.filter((d) => d.status !== "visited").map((d) => (
          <button key={d.id} className="choice" aria-pressed={itinerary.includes(d.id)} disabled={!itinerary.includes(d.id) && itinerary.length >= 3} onClick={() => toggle(d.id)}>{d.name}</button>
        ))}
      </div>
      {stops.length > 1 && (
        <div className="panel mt-5">
          <ol>
            {stops.map((d, i) => (
              <li key={d.id} className="flex items-center gap-2 border-b border-line py-2 last:border-0">
                <span className="w-7 font-display text-3xl">{i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block font-semibold">{d.name}</span><span className="block text-soft">{d.plan || DEST_CATEGORIES[d.category]}</span></span>
                <button className="icon-btn disabled:opacity-30" disabled={i === 0} aria-label={`Move ${d.name} earlier`} onClick={() => move(i, i - 1)}><ArrowUp size={20} aria-hidden /></button>
                <button className="icon-btn disabled:opacity-30" disabled={i === stops.length - 1} aria-label={`Move ${d.name} later`} onClick={() => move(i, i + 1)}><ArrowDown size={20} aria-hidden /></button>
              </li>
            ))}
          </ol>
          <p className="mt-3">{unplaced ? "Some stops have no pin, so distances aren't counted." : `About ${km.toFixed(1)} km in a straight line. Google Maps knows the real roads and traffic.`}</p>
          <div className="mt-3 grid gap-2">
            {!unplaced && <button className="btn btn-line" onClick={() => patch({ itinerary: suggestOrder(stops).map((d) => d.id) })}>Suggest a sensible order</button>}
            <a className="btn" href={directionsUrl(stops)} target="_blank" rel="noopener noreferrer"><Navigation size={18} aria-hidden /> Get directions</a>
          </div>
        </div>
      )}
    </section>
  );
}

function Travel() {
  const s = useStore();
  const me = s.role;
  const them = other(me);
  const [form, setForm] = useState<{ existing?: Destination; start?: LatLng } | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const list = useMemo(() => s.destinations
    .filter((d) => filter === "all" || (filter === "both" ? d.wantedBy.length > 1 : filter === "visited" || filter === "revisit" ? d.status === filter : d.wantedBy.includes(filter)))
    .sort((a, b) => a.priority - b.priority || a.at - b.at), [s.destinations, filter]);
  const pinned = list.filter((d) => d.lat !== null);
  const surprise = s.surprise[me] ?? { choice: "", custom: "" };
  const shot = s.shots[me] ?? { destId: "", concept: "" };
  const setShot = (p: Partial<typeof shot>) => s.patch({ shots: { ...s.shots, [me]: { ...shot, ...p } } });
  const setSurprise = (p: Partial<typeof surprise>) => s.patch({ surprise: { ...s.surprise, [me]: { ...surprise, ...p } } });
  const them_ = { surprise: s.surprise[them], shot: s.shots[them], postcard: s.postcards[them] };

  return (
    <Room world="surabaya" wide back={{ href: "/hq", label: "Cabinet" }}>
      <header className="py-5">
        <p className="text-xl">{NAMES[me]}, our next adventure is waiting.</p>
        <h1 className="mt-2 text-[clamp(3.6rem,19.5vw,10rem)] !leading-[0.85]">Surabaya</h1>
        <p className="mt-5 max-w-lg text-lg">We&apos;ve collected enough memories. It&apos;s time to make new ones. Where should we go next?</p>
      </header>

      <SurabayaMap places={list} onPick={(start) => setForm({ start })} onSelect={(id) => document.getElementById(`place-${id}`)?.scrollIntoView({ behavior: "smooth" })} />
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        <li className="flex items-center gap-2"><i className="h-4 w-4 rounded-full bg-[#c42f6a]" /> Zahra</li>
        <li className="flex items-center gap-2"><i className="h-4 w-4 rounded-sm bg-[#17629a]" /> Ananda</li>
        <li className="flex items-center gap-2"><i className="h-3.5 w-3.5 rotate-45 rounded-sm bg-[#0b5c47]" /> Both of you</li>
      </ul>
      <button className="btn mt-5 w-full sm:w-auto" onClick={() => setForm({})}><Plus size={20} aria-hidden /> Add a place</button>

      <div className="column !mx-0">
        <section className="mt-9">
          <h2 className="text-4xl">Places I want to go with you</h2>
          {s.destinations.length > 0 ? (
            <>
              <div className="reel mt-4 !gap-2">
                {([["all", "Everything"], ["zahra", "Zahra wants"], ["ananda", "Ananda wants"], ["both", "We both want"], ["visited", "Visited"], ["revisit", "Go back"]] as const).map(([v, t]) => (
                  <button key={v} className="choice" aria-pressed={filter === v} onClick={() => setFilter(v)}>{t}</button>
                ))}
              </div>
              <ul className="mt-3 grid gap-5">{list.map((d) => <Place key={d.id} d={d} n={pinned.indexOf(d) + 1} onEdit={() => setForm({ existing: d })} />)}</ul>
              {!list.length && <p className="py-4">Nothing here yet.</p>}
            </>
          ) : <p className="mt-3">Tap the map or add a place. It can be a famous one, or somewhere you once saw in a video.</p>}
        </section>

        {s.destinations.length > 1 && <Itinerary />}

        <section className="mt-14">
          <h2 className="text-5xl">The surprise destination</h2>
          <p className="mt-3 mb-4 text-lg">If I could take you anywhere in Surabaya without telling you the destination first, what kind of place would you want it to be?</p>
          <Choices label="Choose one" value={surprise.choice} onChange={(choice) => setSurprise({ choice })} options={[...SURPRISES, "Something else"].map((x) => [x, x] as const)} />
          {surprise.choice && <div className="mt-4"><Field area label={surprise.choice === "Something else" ? "Describe it" : "Any clues you're willing to give?"} value={surprise.custom} onChange={(custom) => setSurprise({ custom })} /></div>}
          {them_.surprise && <p className="panel mt-4">{NAMES[them]} asked for: {[them_.surprise.choice, them_.surprise.custom].filter(Boolean).join(". ")}</p>}
        </section>

        <section className="mt-14">
          <h2 className="text-5xl">A photo we haven&apos;t taken yet</h2>
          <p className="mt-3 mb-4 text-lg">What kind of photograph do you want us to take during our next adventure?</p>
          <div className="grid gap-4">
            <div className="grid aspect-[4/3] place-items-center border-[0.8rem] border-b-[3rem] border-white bg-[#9ccbd4] text-center">
              {shot.photo ? <div className="relative h-full w-full"><Photo id={shot.photo} alt="Reference for our future photo" className="absolute inset-0 h-full w-full object-cover" /><RemoveButton label="Remove reference photo" onClick={() => { void deleteMedia(shot.photo); setShot({ photo: undefined }); }} /></div>
                : <p className="px-6 font-hand text-xl">{shot.concept || "This frame is empty on purpose."}</p>}
            </div>
            {s.destinations.length > 0 && <Choices label="Where?" value={shot.destId} onChange={(destId) => setShot({ destId })} options={s.destinations.map((d) => [d.id, d.name] as const)} />}
            <Field area label="Describe the photo" value={shot.concept} onChange={(concept) => setShot({ concept })} placeholder="Both of us, badly timed, one of us still eating" />
            {!shot.photo && <PhotoPicker line label="Add a reference from my gallery" onPick={([photo]) => setShot({ photo })} />}
          </div>
          {them_.shot && <div className="panel mt-4"><p>{NAMES[them]} wants to take: {them_.shot.concept}</p>{them_.shot.photo && <Photo id={them_.shot.photo} alt={them_.shot.concept} className="mt-3 w-full" />}</div>}
        </section>

        <section className="mt-14">
          <h2 className="text-5xl">A postcard from the future</h2>
          <p className="mt-3 mb-5 text-lg">Write to yourself after the trip. What do you hope we will remember about it?</p>
          <div className="postcard">
            <div className="mb-2 flex items-start justify-between gap-3">
              <label htmlFor="postcard" className="font-hand text-xl">Dear {NAMES[me]},</label>
              <svg viewBox="0 0 60 72" className="w-14 shrink-0" aria-hidden><path d="M2 2h56v68H2z" fill="#1b6e9c" stroke="#fffdf6" strokeWidth="4" strokeDasharray="5 3" /><path d="M9 40c10-13 28-15 42-3l-7 3 4 7c-14 2-28 2-39-7z" fill="#cbe7ee" /><path d="M29 30l7-10 3 13z" fill="#cbe7ee" /><circle cx="19" cy="38" r="1.8" fill="#1b6e9c" /><path d="M8 56c6-4 9 4 15 0s9 4 15 0 9 4 14 0" stroke="#ffcf5c" strokeWidth="3" fill="none" /></svg>
            </div>
            <textarea id="postcard" rows={6} maxLength={700} value={s.postcards[me]} onChange={(e) => s.patch({ postcards: { ...s.postcards, [me]: e.target.value } })} />
          </div>
          <p className="mt-4 text-soft">Everything on this page saves as you type.</p>
          {them_.postcard && <blockquote className="postcard mt-6 whitespace-pre-line font-hand text-xl">{them_.postcard}<footer className="mt-3">{NAMES[them]}</footer></blockquote>}
        </section>

        {s.destinations.length > 0 && (
          <section className="mt-16 border-t-2 border-line pt-8">
            <h2 className="text-5xl">Our next adventure: Surabaya</h2>
            <p className="mt-3 text-lg">{plural(s.destinations.length, "place")} on the map{s.itinerary.length ? `, ${s.itinerary.length} on the itinerary` : ""}.</p>
            <p className="mt-6 text-xl leading-relaxed">I don&apos;t know which places we&apos;ll visit, what food we&apos;ll try, or what unexpected things will happen along the way. But I already know one thing. I&apos;m looking forward to discovering another city with you.</p>
            <Link href="/finale" className="btn mt-7 w-full">One page is left</Link>
          </section>
        )}
      </div>
      {form && <DestinationForm existing={form.existing} start={form.start} onClose={() => setForm(null)} />}
    </Room>
  );
}

export default function Page() {
  return <Guard chapter="surabaya"><Travel /></Guard>;
}

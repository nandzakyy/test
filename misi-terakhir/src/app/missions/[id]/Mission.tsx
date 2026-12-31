"use client";
import Link from "next/link";
import { useState } from "react";
import { ExternalLink, Phone } from "lucide-react";
import { Guard } from "@/components/Guard";
import { Photo, PhotoPicker, RemoveButton } from "@/components/photo";
import { Choices, Field, Room } from "@/components/ui";
import { MISSIONS } from "@/data/missions";
import { GALLERY_HUNTS } from "@/data/prompts";
import { isCorrect, isTwinCode, normalise } from "@/lib/answers";
import { activeMissions } from "@/lib/content";
import { deleteMedia } from "@/lib/photos";
import { sfx } from "@/lib/sound";
import { newId, useStore } from "@/lib/store";
import type { MissionId } from "@/lib/types";

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  return <a className="btn w-full" href={href} target="_blank" rel="noopener noreferrer">{children} <ExternalLink size={18} aria-hidden /></a>;
}

function Answer({ id, onRight }: { id: MissionId; onRight: () => void }) {
  const content = useStore((s) => s.content);
  const discover = useStore((s) => s.discover);
  const [value, setValue] = useState("");
  const [tries, setTries] = useState(0);
  const [message, setMessage] = useState("");
  const [help, setHelp] = useState(false);
  const twin = id === "twin";
  const text = id === "twin" || id === "gallery" ? undefined : content.missions[id];

  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (normalise(value) === "sebentarlagi") {
      discover("sebentar-lagi");
      setMessage("Sebentar lagi… Sebentar lagi… Fine, that isn't the code. But it is on file as your most quoted sentence.");
      return;
    }
    if (isTwinCode(value, content.seed, Date.now()) || (text && (await isCorrect(value, text.answers)))) {
      onRight();
      return;
    }
    sfx.wrong();
    setTries((t) => t + 1);
    setMessage(twin ? "That code has expired, or was misheard. Ask for the one on his screen right now." : "That isn't it. Check the spelling, then try again.");
  }

  return (
    <form onSubmit={check} className="mt-6 grid gap-3">
      <Field label={twin ? "The four digits" : text?.question || "Enter the code"} value={value} onChange={setValue} autoComplete="off" autoCapitalize="none"
        inputMode={twin ? "numeric" : "text"} maxLength={twin ? 6 : 200} />
      <p role="alert" className="font-semibold empty:hidden">{message}</p>
      {text?.hint && tries >= 2 && <p>Hint: {text.hint}</p>}
      <button className="btn" disabled={!value.trim()}>Unlock this memory</button>
      {!twin && (help
        ? <p>Call Ananda and ask for his live code: four digits that change every minute. Type them above and the file will open.</p>
        : <button type="button" className="btn btn-bare justify-self-start" onClick={() => setHelp(true)}>I&apos;m stuck</button>)}
    </form>
  );
}

function Exhibit({ onRight }: { onRight: () => void }) {
  const { role, putMemory } = useStore();
  const [hunt, setHunt] = useState("");
  const [photo, setPhoto] = useState("");
  const [text, setText] = useState("");
  return (
    <div className="mt-6 grid gap-5">
      <Choices label="Choose what to look for" value={hunt} onChange={setHunt} options={GALLERY_HUNTS.map((h) => [h, h] as const)} />
      {hunt && (photo ? (
        <figure className="relative">
          <Photo id={photo} alt="The photo you chose" className="w-full" />
          <RemoveButton label="Remove this photo" onClick={() => { void deleteMedia(photo); setPhoto(""); }} />
        </figure>
      ) : (
        <PhotoPicker label="Search my gallery" onPick={([id]) => setPhoto(id)} />
      ))}
      {photo && (
        <>
          <Field area label="What's the story behind it?" value={text} onChange={setText} note="Only you and Ananda will read this, and he only gets it if you send it to him." />
          <button className="btn" onClick={() => {
            putMemory({ id: newId(), by: role, promptId: "mission", title: hunt, text: text.trim(), photos: [{ id: photo, caption: "" }], favourite: false, source: "mission", at: Date.now() });
            onRight();
          }}>File it as evidence</button>
        </>
      )}
    </div>
  );
}

function File({ id }: { id: MissionId }) {
  const s = useStore();
  const [fresh, setFresh] = useState(false);
  const m = MISSIONS[id];
  const c = s.content;
  const active = activeMissions(c);
  const text = id === "twin" || id === "gallery" ? undefined : c.missions[id];
  const done = !!s.recovered[id];
  const remaining = active.filter((x) => !s.recovered[x] && x !== id);

  if (id === "twin" ? !s.hasContent || active.some((x) => !s.recovered[x]) : !active.includes(id)) {
    return (
      <Room world="casefile" back={{ href: "/missions", label: "Files" }}>
        <h1 className="text-5xl">This file isn&apos;t part of your mission</h1>
      </Room>
    );
  }

  function win() {
    s.recover(id);
    if (id === "twin") s.discover("twin");
    setFresh(true);
    sfx.stamp();
    setTimeout(sfx.right, 260);
    navigator.vibrate?.(60);
    window.scrollTo({ top: 0 });
  }

  const reward = text?.reward || (id === "twin"
    ? "The code was never the point. A year of messages, and the last file only opens with your voice in it."
    : id === "gallery" ? "Exhibit received. It's in the memory archive now, with your story attached."
      : "This memory is yours again.");

  return (
    <Room world="casefile" back={{ href: "/missions", label: "Files" }}>
      <article className="carbon">
        <h1 className="text-[2.7rem]">{m.title}</h1>
        {done ? (
          <>
            <p className={`stamp my-5 text-3xl ${fresh ? "hit" : ""}`} role="status">Recovered</p>
            <p className="whitespace-pre-line font-hand text-xl leading-relaxed">{reward}</p>
            <Link className="btn mt-7 w-full" href={remaining.length ? `/missions/${remaining[0]}` : "/hq"}>
              {remaining.length ? "Open the next file" : "Back to the cabinet"}
            </Link>
          </>
        ) : (
          <>
            <p className="mt-4 mb-6 text-lg">{m.brief}</p>
            {id === "message" && <Out href={`https://wa.me/${c.whatsapp}?text=${encodeURIComponent("Mission 01 accepted. I'm ready to recover our first memory.")}`}>Report on WhatsApp</Out>}
            {id === "soundtrack" && <Out href={c.spotify}>Open the playlist</Out>}
            {id === "location" && (
              <>
                <p className="mb-5 font-display text-[2.6rem] leading-none tabular-nums">{c.lat!.toFixed(5)}<br />{c.lng!.toFixed(5)}</p>
                <Out href={`https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`}>Follow the coordinates</Out>
              </>
            )}
            {id === "letter" && (
              <>
                <p className="mb-5">Look for the subject <strong>“{c.subject}”</strong>. If it isn&apos;t in your inbox, check spam and promotions.</p>
                <Out href={`https://mail.google.com/mail/u/0/#search/${encodeURIComponent(c.subject)}`}>Search in Gmail</Out>
                <p className="mt-3">You can also open your mail app yourself and come back here.</p>
              </>
            )}
            {id === "twin" && c.whatsapp && <a className="btn w-full" href={`tel:+${c.whatsapp}`}><Phone size={19} aria-hidden /> Call Ananda</a>}
            {id === "gallery" ? <Exhibit onRight={win} /> : <Answer id={id} onRight={win} />}
          </>
        )}
      </article>
    </Room>
  );
}

export function Mission({ id }: { id: MissionId }) {
  return <Guard chapter="missions"><File id={id} /></Guard>;
}

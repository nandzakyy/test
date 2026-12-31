"use client";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Heart, Pencil } from "lucide-react";
import { Guard } from "@/components/Guard";
import { Photo, PhotoPicker, RemoveButton } from "@/components/photo";
import { Print } from "@/components/Print";
import { Field, Room, Sheet } from "@/components/ui";
import { VoicePlayer, VoiceRecorder } from "@/components/Voice";
import { PROMPTS } from "@/data/prompts";
import { deleteMedia } from "@/lib/photos";
import { sfx } from "@/lib/sound";
import { newId, useStore } from "@/lib/store";
import { NAMES, other, type Memory } from "@/lib/types";

type Topic = { id: string; title: string; ask: string };

function Composer({ topic, existing, onClose }: { topic: Topic | null; existing?: Memory; onClose: () => void }) {
  const { role, putMemory, removeMemory } = useStore();
  const [title, setTitle] = useState(existing?.title ?? topic?.title ?? "");
  const [text, setText] = useState(existing?.text ?? "");
  const [photos, setPhotos] = useState(existing?.photos ?? []);
  const [voice, setVoice] = useState(existing?.voice);
  const [confirm, setConfirm] = useState(false);
  const swap = (i: number, j: number) => setPhotos((p) => p.map((x, k) => (k === i ? p[j] : k === j ? p[i] : x)));
  const ok = title.trim() && (text.trim() || photos.length || voice);

  // Files are only deleted once the change is kept, so closing the sheet undoes it.
  function save() {
    const m: Memory = {
      id: existing?.id ?? newId(), by: role, promptId: existing?.promptId ?? topic?.id ?? "own", title: title.trim(), text: text.trim(), photos, voice,
      favourite: existing?.favourite ?? false, source: existing?.source ?? "archive", at: existing?.at ?? Date.now(),
    };
    existing?.photos.filter((p) => !photos.some((q) => q.id === p.id)).forEach((p) => void deleteMedia(p.id));
    if (existing?.voice && existing.voice !== voice) void deleteMedia(existing.voice);
    putMemory(m);
    sfx.shutter();
    onClose();
  }

  return (
    <Sheet title={existing ? "Edit this memory" : "Your version"} onClose={onClose}>
      <div className="grid gap-5">
        {topic ? <div><p className="font-display text-2xl leading-tight">{topic.title}</p><p className="mt-2">{topic.ask}</p></div>
          : <Field label="What should we call it?" value={title} onChange={setTitle} placeholder="The night the power went out" />}
        <Field label="What do you remember?" area value={text} onChange={setText} />
        {photos.map((p, i) => (
          <div key={p.id} className="relative">
            <Photo id={p.id} alt={p.caption || `Photo ${i + 1}`} className="max-h-72 w-full object-cover" />
            <RemoveButton label={`Remove photo ${i + 1}`} onClick={() => setPhotos((x) => x.filter((q) => q.id !== p.id))} />
            <div className="mt-2 flex items-end gap-1">
              <div className="flex-1"><Field label={`Caption for photo ${i + 1}`} value={p.caption} onChange={(v) => setPhotos((x) => x.map((q) => (q.id === p.id ? { ...q, caption: v } : q)))} /></div>
              {photos.length > 1 && (
                <>
                  <button className="icon-btn" disabled={i === 0} onClick={() => swap(i, i - 1)} aria-label={`Move photo ${i + 1} earlier`}><ArrowLeft size={20} aria-hidden /></button>
                  <button className="icon-btn" disabled={i === photos.length - 1} onClick={() => swap(i, i + 1)} aria-label={`Move photo ${i + 1} later`}><ArrowRight size={20} aria-hidden /></button>
                </>
              )}
            </div>
          </div>
        ))}
        <PhotoPicker line multiple label={photos.length ? "Add more photos" : "Choose from my gallery"} onPick={(ids) => setPhotos((p) => [...p, ...ids.map((id) => ({ id, caption: "" }))])} />
        {voice ? <div className="grid gap-2"><VoicePlayer id={voice} /><button className="btn btn-bare justify-self-start" onClick={() => setVoice(undefined)}>Remove recording</button></div> : <VoiceRecorder onSaved={setVoice} />}
        <button className="btn" disabled={!ok} onClick={save}>{existing ? "Save changes" : "Put it in the archive"}</button>
        {existing && <button className="btn btn-bare" onClick={() => {
          if (!confirm) return setConfirm(true);
          existing.photos.forEach((p) => void deleteMedia(p.id));
          void deleteMedia(existing.voice);
          removeMemory(existing.id);
          onClose();
        }}>{confirm ? "Tap again to delete it for good" : "Delete this memory"}</button>}
      </div>
    </Sheet>
  );
}

function Side({ m, onEdit }: { m: Memory; onEdit?: () => void }) {
  const putMemory = useStore((s) => s.putMemory);
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="font-display text-2xl">{NAMES[m.by]}</h4>
        {onEdit && (
          <span className="flex">
            <button className="icon-btn" aria-pressed={m.favourite} aria-label="Favorite" onClick={() => putMemory({ ...m, favourite: !m.favourite })}><Heart size={20} fill={m.favourite ? "currentColor" : "none"} aria-hidden /></button>
            <button className="icon-btn" aria-label={`Edit ${m.title}`} onClick={onEdit}><Pencil size={18} aria-hidden /></button>
          </span>
        )}
      </div>
      {m.text && <p className="mb-3 whitespace-pre-line">{m.text}</p>}
      <div className={`grid gap-3 ${m.photos.length > 1 ? "grid-cols-2" : ""}`}>{m.photos.map((p) => <Print key={p.id} id={p.id} caption={p.caption} />)}</div>
      {m.voice && <div className="mt-3"><VoicePlayer id={m.voice} /></div>}
    </div>
  );
}

function Archive() {
  const s = useStore();
  const [open, setOpen] = useState<{ topic: Topic | null; existing?: Memory } | null>(null);
  const me = s.role;
  const them = other(me);
  const told: Topic[] = s.content.perspectives.map((p) => ({ id: p.id, title: p.title, ask: "You were both there. Write your version first. Then you can open Ananda's." }));
  const topics = [...told, ...PROMPTS];
  const mine = (id: string) => s.memories.find((m) => m.by === me && m.promptId === id);

  const theirs = (id: string): Memory | undefined => {
    const sent = s.memories.find((m) => m.by === them && m.promptId === id);
    const written = me === "zahra" ? s.content.perspectives.find((p) => p.id === id) : undefined;
    return sent ?? (written && { id: `c-${id}`, by: "ananda", promptId: id, title: written.title, text: written.text, photos: [], favourite: false, source: "archive", at: 0 });
  };
  const ids = new Set(topics.map((t) => t.id));
  const loose = s.memories.filter((m) => !ids.has(m.promptId)).sort((a, b) => Number(b.favourite) - Number(a.favourite) || b.at - a.at);

  return (
    <Room world="darkroom" back={{ href: "/hq", label: "Cabinet" }}>
      <h1 className="text-6xl">Two people. Two perspectives. One shared year.</h1>
      <p className="mt-4 mb-8 text-lg">Nobody remembers a day the same way. Write down your version, and only then will the other one come out of the envelope.</p>

      <ul className="grid gap-4">
        {topics.map((t) => {
          const a = mine(t.id);
          const b = theirs(t.id);
          return (
            <li key={t.id} className="border-t-2 border-line pt-4">
              <h2 className="text-[1.75rem]">{t.title}</h2>
              {!a ? (
                <>
                  <p className="mt-2 mb-3 text-soft">{b ? `${NAMES[them]} has already written about this. It stays sealed until you do.` : t.ask}</p>
                  <button className={`btn ${b ? "" : "btn-line"}`} onClick={() => setOpen({ topic: t })}>Write my version</button>
                </>
              ) : (
                <div className="panel mt-3 grid gap-6 sm:grid-cols-2">
                  <Side m={a} onEdit={() => setOpen({ topic: t, existing: a })} />
                  {b ? <Side m={b} /> : <p className="self-center text-soft">{NAMES[them]}&apos;s version isn&apos;t here yet. It arrives with {NAMES[them]}&apos;s envelope.</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <section className="mt-10 border-t-2 border-line pt-5">
        <h2 className="text-4xl">On the drying line</h2>
        <p className="mt-2 mb-4 text-soft">Anything that doesn&apos;t fit a question goes here.</p>
        <button className="btn" onClick={() => setOpen({ topic: null })}>Add a memory of my own</button>
        <ul className="mt-6 grid gap-5">
          {loose.map((m) => (
            <li key={m.id} className="panel">
              <h3 className="mb-3 text-2xl">{m.title}</h3>
              <Side m={m} onEdit={m.by === me ? () => setOpen({ topic: null, existing: m }) : undefined} />
            </li>
          ))}
        </ul>
      </section>
      {open && <Composer topic={open.topic} existing={open.existing} onClose={() => setOpen(null)} />}
    </Room>
  );
}

export default function Page() {
  return <Guard chapter="archive"><Archive /></Guard>;
}

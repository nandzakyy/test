"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Circle, Mail, Send } from "lucide-react";
import { Field, Room } from "@/components/ui";
import { inAct } from "@/data/awards";
import { twinCode } from "@/lib/answers";
import { activeMissions, cleanPhone, cleanSpotify, encodeContent, sealDraft, type Draft } from "@/lib/content";
import { isShortLink, mapsUrl, parseCoords, parseMapsUrl } from "@/lib/maps";
import { newId, plural, useStore } from "@/lib/store";
import { useNow } from "@/lib/time";

const LONG = 6000;

function Block({ title, ok, children }: { title: string; ok: boolean; children: React.ReactNode }) {
  return (
    <details className="border-t-2 border-line">
      <summary className="flex min-h-14 list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
        {ok ? <Check size={22} aria-label="Ready" /> : <Circle size={20} aria-label="Not filled in" />}
        <span className="font-display text-2xl">{title}</span>
      </summary>
      <div className="grid gap-4 pb-6">{children}</div>
    </details>
  );
}

const acrostic = (s: string) => s.split("\n").map((l) => l.trim()[0] ?? "").join("").toUpperCase();

export default function DirectorsRoom() {
  const s = useStore();
  const now = useNow();
  const d = s.draft;
  const [coords, setCoords] = useState(d.lat !== null ? `${d.lat}, ${d.lng}` : "");
  const [coordNote, setCoordNote] = useState("");
  const [link, setLink] = useState("");
  const [qr, setQr] = useState("");
  const [note, setNote] = useState("");
  const [active, setActive] = useState<string[]>([]);

  const set = (p: Partial<Draft>) => { setLink(""); setQr(""); s.patch({ draft: { ...useStore.getState().draft, ...p } }); };
  const setM = (k: keyof Draft["missions"], p: Partial<Draft["missions"]["message"]>) => set({ missions: { ...d.missions, [k]: { ...d.missions[k], ...p } } });

  // The seed makes this pair's live codes their own.
  useEffect(() => {
    const st = useStore.getState();
    if (st.draft.seed === "misi-terakhir-2026") st.patch({ draft: { ...st.draft, seed: newId() } });
  }, []);
  useEffect(() => {
    let live = true;
    void sealDraft(d).then((c) => live && setActive(activeMissions(c)));
    return () => { live = false; };
  }, [d]);

  async function place(v: string) {
    setCoords(v);
    setCoordNote("");
    let p = parseCoords(v);
    const u = p ? null : mapsUrl(v);
    if (u && !isShortLink(u)) p = parseMapsUrl(u).point;
    else if (u) {
      try {
        const r = await fetch(`/api/resolve-map?url=${encodeURIComponent(u.href)}`);
        p = r.ok ? (await r.json()).point : null;
      } catch { p = null; }
    }
    set({ lat: p?.lat ?? null, lng: p?.lng ?? null });
    if (v.trim()) setCoordNote(p ? `Pin at ${p.lat}, ${p.lng}` : "No coordinates in that. In Google Maps, press and hold the place, then copy the numbers.");
  }

  async function make() {
    const url = `${window.location.origin}/#m=${await encodeContent(await sealDraft(d))}`;
    setLink(url);
    setNote("");
    try {
      const { toDataURL } = await import("qrcode");
      setQr(await toDataURL(url, { errorCorrectionLevel: "L", margin: 2, width: 720 }));
    } catch {
      setQr("");
    }
  }

  async function send() {
    try {
      if (navigator.share) await navigator.share({ title: "Misi Terakhir 2026", url: link });
      else {
        await navigator.clipboard.writeText(link);
        setNote("Link copied. Paste it into your chat with Zahra.");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setNote("Sharing didn't work. Press and hold the link below to copy it.");
    }
  }

  const m = d.missions;
  const personal = Number(!!d.hqNote) + Number(!!d.secret) + Number(!!d.finalLetter);
  return (
    <Room world="surabaya" back={{ href: "/hq", label: "Cabinet" }}>
      <h1 className="text-6xl">The director&apos;s room</h1>
      <p className="mt-4 text-lg">Only you should be in here, Ananda. Fill in what you have, then send Zahra her invite link. Anything you leave empty is quietly left out, so she never reaches a dead end.</p>

      <section className="panel mt-6 text-center" aria-live="off">
        <h2 className="text-2xl">Your live code</h2>
        <p className="font-display text-7xl tabular-nums">{twinCode(d.seed, now)}</p>
        <p>Changes in {60 - (Math.floor(now / 1000) % 60)} seconds. When Zahra calls, read it to her. It also opens any file she&apos;s stuck on.</p>
      </section>

      <h2 className="mt-10 mb-3 text-4xl">The five memories</h2>
      <p className="mb-4">{plural(active.length, "mission")} ready. The gallery mission needs nothing from you. Separate several accepted answers with commas. Capitals and spaces don&apos;t matter.</p>

      <Block title="WhatsApp" ok={active.includes("message")}>
        <Field label="Your WhatsApp number" type="tel" value={d.whatsapp} onChange={(whatsapp) => set({ whatsapp })} placeholder="0812…" note={d.whatsapp && !cleanPhone(d.whatsapp) ? "That number looks incomplete." : "Also used for the call button in the secret sixth mission."} />
        <Field label="Code at the end of your voice note" value={m.message.answers} onChange={(answers) => setM("message", { answers })} note="Record the voice note now. When her report arrives, send it." />
        <Field label="Hint after two wrong tries" value={m.message.hint} onChange={(hint) => setM("message", { hint })} />
        <Field area label="What she reads when she gets it right" value={m.message.reward} onChange={(reward) => setM("message", { reward })} />
      </Block>
      <Block title="Spotify" ok={active.includes("soundtrack")}>
        <Field label="Playlist link" type="url" value={d.spotify} onChange={(spotify) => set({ spotify })} maxLength={500} note={d.spotify && !cleanSpotify(d.spotify) ? "Use a link that starts with https://open.spotify.com" : "Make sure the playlist is public or shared."} />
        <Field label="The question" value={m.soundtrack.question} onChange={(question) => setM("soundtrack", { question })} placeholder="What do the first letters of the songs spell?" />
        <Field label="Answer" value={m.soundtrack.answers} onChange={(answers) => setM("soundtrack", { answers })} />
        <Field label="Hint after two wrong tries" value={m.soundtrack.hint} onChange={(hint) => setM("soundtrack", { hint })} />
        <Field area label="What she reads when she gets it right" value={m.soundtrack.reward} onChange={(reward) => setM("soundtrack", { reward })} />
      </Block>
      <Block title="Google Maps" ok={active.includes("location")}>
        <Field label="The place" value={coords} onChange={(v) => void place(v)} maxLength={2000} placeholder="-7.95, 112.61 or a Google Maps link" note={coordNote} />
        <Field label="The question" value={m.location.question} onChange={(question) => setM("location", { question })} placeholder="What is this place called?" />
        <Field label="Answer" value={m.location.answers} onChange={(answers) => setM("location", { answers })} note="Add the nicknames too." />
        <Field label="Hint after two wrong tries" value={m.location.hint} onChange={(hint) => setM("location", { hint })} />
        <Field area label="What she reads when she gets it right" value={m.location.reward} onChange={(reward) => setM("location", { reward })} />
      </Block>
      <Block title="Email" ok={active.includes("letter")}>
        <Field label="Subject line" value={d.subject} onChange={(subject) => set({ subject })} />
        <Field area label="The letter" value={d.letterBody} onChange={(letterBody) => set({ letterBody })} note={d.letterBody ? `First letters of each line: ${acrostic(d.letterBody)}` : "The first letter of every line should spell the answer. Press return to start a new line, and keep lines short."} />
        <a className="btn btn-line" href={`mailto:?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(d.letterBody.replace(/\n/g, "\r\n"))}`}><Mail size={19} aria-hidden /> Write it in my mail app</a>
        <Field label="Answer" value={m.letter.answers} onChange={(answers) => setM("letter", { answers })} />
        <Field label="Hint after two wrong tries" value={m.letter.hint} onChange={(hint) => setM("letter", { hint })} />
        <Field area label="What she reads when she gets it right" value={m.letter.reward} onChange={(reward) => setM("letter", { reward })} />
      </Block>

      <h2 className="mt-10 mb-3 text-4xl">In your own words</h2>
      <Block title="Your side of the story" ok={d.perspectives.some((p) => p.title && p.text)}>
        <p>Name something you both lived through and write your version. She has to write hers before she can read yours.</p>
        {d.perspectives.map((p, i) => (
          <div key={p.id} className="panel grid gap-3">
            <Field label={`Event ${i + 1}`} value={p.title} onChange={(title) => set({ perspectives: d.perspectives.map((x) => (x.id === p.id ? { ...x, title } : x)) })} />
            <Field area label="How you remember it" value={p.text} onChange={(text) => set({ perspectives: d.perspectives.map((x) => (x.id === p.id ? { ...x, text } : x)) })} />
            <button className="btn btn-bare justify-self-start" onClick={() => set({ perspectives: d.perspectives.filter((x) => x.id !== p.id) })}>Remove event {i + 1}</button>
          </div>
        ))}
        {d.perspectives.length < 12 && <button className="btn btn-line" onClick={() => set({ perspectives: [...d.perspectives, { id: `p-${newId()}`, title: "", text: "" }] })}>Add an event</button>}
      </Block>
      <Block title="Notes and the final letter" ok={personal === 3}>
        <Field area label="Handwritten note on the calendar" value={d.hqNote} onChange={(hqNote) => set({ hqNote })} />
        <Field area label="Secret message" value={d.secret} onChange={(secret) => set({ secret })} note="Hidden behind the red stamp. She has to tap it seven times." />
        <Field area label="The final letter" value={d.finalLetter} onChange={(finalLetter) => set({ finalLetter })} maxLength={12000} note="Leave it empty to use the letter I drafted. Either way, it also quotes the winners she chose." />
        <Link className="btn btn-bare justify-self-start" href="/finale">Read the drafted letter in the finale</Link>
      </Block>
      <Block title="Hidden awards" ok={inAct("hidden").some((c) => d.hidden[c.id])}>
        <p>These appear after her seventh award. Your note is shown above the ballot.</p>
        {inAct("hidden").map((c) => <Field key={c.id} area label={c.name} value={d.hidden[c.id] ?? ""} onChange={(v) => set({ hidden: { ...d.hidden, [c.id]: v } })} />)}
      </Block>

      <h2 className="mt-10 mb-3 text-4xl">Send the invitation</h2>
      <p>Your words travel inside the link itself, so they never reach a server. Answers are scrambled, but a determined person could decode the rest. Send it only to Zahra. If you change something later, make a new link: opening it keeps her progress.</p>
      {link ? (
        <div className="panel mt-4 grid gap-4">
          <button className="btn" onClick={() => void send()}><Send size={19} aria-hidden /> Send the invite link</button>
          {link.length > LONG && <p role="alert">This link is very long ({link.length} characters) and a chat app may cut it. Send her the plain address, then your envelope, which carries the same words.</p>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr ? <figure><img src={qr} alt="QR code for Zahra's invite link" className="w-full max-w-80" /><figcaption className="mt-2">Or let her scan it from your screen.</figcaption></figure> : <p>There&apos;s too much text for a QR code. The link still works.</p>}
          <p className="max-h-24 overflow-y-auto break-all text-sm select-all">{link}</p>
          <p role="status" className="empty:hidden">{note}</p>
        </div>
      ) : <button className="btn mt-4 w-full" onClick={() => void make()}>Make Zahra&apos;s invite link</button>}

      <h2 className="mt-10 mb-3 text-4xl">Your own turn</h2>
      <p>Vote, add memories and pin places as yourself on your own phone. Then swap envelopes with her.</p>
      {s.role === "ananda" ? (
        <div className="mt-4 grid gap-2">
          <Link className="btn btn-line" href="/hq">Go to the cabinet as Ananda</Link>
          <button className="btn btn-bare" onClick={() => s.patch({ role: "zahra" })}>Preview this phone as Zahra</button>
        </div>
      ) : <button className="btn btn-line mt-4 w-full" onClick={async () => s.patch({ role: "ananda", accepted: s.accepted ?? Date.now(), content: await sealDraft(d), hasContent: true })}>This is Ananda&apos;s phone</button>}
    </Room>
  );
}

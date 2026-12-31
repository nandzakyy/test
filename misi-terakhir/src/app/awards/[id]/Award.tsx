"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, Share2 } from "lucide-react";
import { Confetti } from "@/components/Confetti";
import { Guard } from "@/components/Guard";
import { Photo, PhotoPicker, RemoveButton } from "@/components/photo";
import { Field, Room } from "@/components/ui";
import { Winner } from "@/components/Winner";
import { actOf, byId, HIDDEN_AFTER, nextCategory, type Category } from "@/data/awards";
import { ACT_COLORS, certificateImage, sameWinner } from "@/lib/certificate";
import { deleteMedia } from "@/lib/photos";
import { shareFile } from "@/lib/share";
import { sfx } from "@/lib/sound";
import { newId, useStore } from "@/lib/store";
import { NAMES, other, type AwardResult, type Nominee } from "@/lib/types";

const ROLL = 2.4;

function Reveal({ cat, result, onDone }: { cat: Category; result: AwardResult; onDone: () => void }) {
  const still = useReducedMotion();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!still) sfx.drumroll(ROLL);
    const t = setTimeout(() => {
      setOpen(true);
      sfx.fanfare();
      navigator.vibrate?.([40, 60, 120]);
    }, still ? 0 : ROLL * 1000);
    return () => clearTimeout(t);
  }, [still]);
  const col = ACT_COLORS[cat.act];
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto overflow-x-hidden" style={{ background: "#35080f" }} role="dialog" aria-modal="true" aria-label={cat.name}>
      <div className="mx-auto grid min-h-dvh max-w-xl content-center pb-[calc(2rem+env(safe-area-inset-bottom))]">
        {open && (
          <>
            <Winner cat={cat} result={result} heading="h1" />
            <div className="p-5"><button autoFocus className="btn w-full" onClick={onDone}>Take a bow</button></div>
          </>
        )}
      </div>
      <motion.div className="curtain !fixed left-0" animate={{ x: open ? "-101%" : 0 }} transition={{ duration: 1.5, ease: [0.7, 0, 0.2, 1] }} />
      <motion.div className="curtain !fixed right-0" animate={{ x: open ? "101%" : 0 }} transition={{ duration: 1.5, ease: [0.7, 0, 0.2, 1] }} />
      {!open && <p className="fixed inset-0 z-10 grid place-items-center px-8 text-center font-display text-4xl text-[#f9e4da]" role="status">And the award goes to…</p>}
      {open && <Confetti colors={[col.bg, col.accent, "#e0b963", "#f9e4da"]} />}
    </div>
  );
}

function Compare({ cat }: { cat: Category }) {
  const s = useStore();
  const them = other(s.role);
  const theirs = s.awards[them][cat.id];
  if (!theirs) return cat.duo ? <p className="mt-6 text-soft">{NAMES[them]} votes in this one too. The other result arrives with {NAMES[them]}&apos;s envelope.</p> : null;
  const same = sameWinner(s, cat.id);
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-3xl">{same ? "The jury agrees" : `${NAMES[them]} saw it differently`}</h2>
      <Winner cat={cat} result={theirs} heading="h3" />
      <button className="btn btn-bare mt-2" onClick={() => s.patch({ agreed: { ...s.agreed, [cat.id]: !same } })}>
        {same ? "Actually, we meant different things" : "Wait, we meant the same thing"}
      </button>
    </section>
  );
}

function Ballot({ cat }: { cat: Category }) {
  const s = useStore();
  const saved = s.awards[s.role][cat.id];
  const act = actOf(cat);
  const [nominees, setNominees] = useState<Nominee[]>(saved?.nominees ?? []);
  const [winner, setWinner] = useState(saved?.winner ?? "");
  const [why, setWhy] = useState(saved?.why ?? "");
  const [editing, setEditing] = useState(!saved);
  const [reveal, setReveal] = useState<AwardResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const next = nextCategory(s.awards[s.role], cat.id);
  const fromAnanda = cat.act === "hidden" && s.role === "zahra" ? s.content.hidden[cat.id] : "";
  const chosen = nominees.find((n) => n.id === winner);
  const ready = chosen && (chosen.photo || chosen.title.trim());
  const back = { href: "/awards", label: "Programme" };

  if (cat.act === "hidden" && !saved && Object.keys(s.awards[s.role]).length < HIDDEN_AFTER) {
    return <Room world="velvet" back={back}><h1 className="text-5xl">This page of the programme is still blank</h1></Room>;
  }

  const add = (list: Nominee[]) => {
    setNominees((n) => [...n, ...list]);
    if (!winner && nominees.length === 0 && list.length === 1) setWinner(list[0].id);
  };

  function present() {
    // Rows left empty are dropped rather than printed as blank nominees.
    const kept = nominees.map((n) => ({ ...n, title: n.title.trim() })).filter((n) => n.photo || n.title);
    const r = { nominees: kept, winner, why: why.trim(), at: Date.now() };
    saved?.nominees.filter((n) => n.photo && !kept.some((k) => k.photo === n.photo)).forEach((n) => void deleteMedia(n.photo));
    setNominees(kept);
    s.putAward(cat.id, r);
    setReveal(r);
  }

  async function share() {
    if (!saved) return;
    setBusy(true);
    setMessage("");
    try {
      const how = await shareFile(await certificateImage(cat, saved, s.role), `award-${cat.id}.jpg`, cat.name);
      if (how === "saved") setMessage("The certificate is in your downloads.");
    } catch {
      setMessage("The certificate couldn't be made. Close other tabs, then try again.");
    }
    setBusy(false);
  }

  if (saved && !editing && !reveal) {
    return (
      <Room world="velvet" back={back}>
        <Winner cat={cat} result={saved} heading="h1" />
        <div className="mt-5 grid gap-3">
          {next ? <Link className="btn" href={`/awards/${next.id}`}>Next: {next.name}</Link> : <Link className="btn" href="/hall">Every award is presented. See the Hall of Fame</Link>}
          <button className="btn btn-line" disabled={busy} onClick={() => void share()}><Share2 size={19} aria-hidden /> {busy ? "Printing the certificate…" : "Share the certificate"}</button>
          <p role="status" className="empty:hidden">{message}</p>
          <div className="flex justify-between">
            <button className="btn btn-bare" onClick={() => setEditing(true)}>Change the vote</button>
            <button className="btn btn-bare" onClick={() => {
              if (!confirm) return setConfirm(true);
              saved.nominees.forEach((n) => void deleteMedia(n.photo));
              s.putAward(cat.id, null);
              setNominees([]);
              setWinner("");
              setWhy("");
              setConfirm(false);
              setEditing(true);
            }}>{confirm ? "Tap again to withdraw it" : "Withdraw this award"}</button>
          </div>
        </div>
        <Compare cat={cat} />
      </Room>
    );
  }

  return (
    <Room world="velvet" back={back}>
      <div className="h-2 w-24" style={{ background: ACT_COLORS[cat.act].bg }} aria-hidden />
      <h1 className="mt-5 text-[clamp(2.8rem,13vw,4.5rem)]">{cat.name}</h1>
      <p className="mt-4 text-xl">{cat.question}</p>
      {fromAnanda && <blockquote className="panel mt-5 whitespace-pre-line font-hand text-xl leading-relaxed">{fromAnanda}<footer className="mt-2">Ananda</footer></blockquote>}

      <div className="mt-7 flex flex-wrap items-start gap-3">
        <PhotoPicker multiple label={nominees.length ? "Add more nominees" : "Nominate from my gallery"} onPick={(ids) => add(ids.map((photo) => ({ id: newId(), title: "", photo })))} />
        <button className="btn btn-line" onClick={() => add([{ id: newId(), title: "" }])}>Nominate without a photo</button>
      </div>

      {nominees.length > 0 && (
        <>
          <h2 className="mt-9 text-3xl">{nominees.length === 1 ? "The only nominee" : "The nominees"}</h2>
          <p className="mt-1 mb-4 text-soft">Name each {act.noun}, then crown one.</p>
          <ul className="reel">
            {nominees.map((n, i) => (
              <li key={n.id} className={`panel relative w-[min(78vw,20rem)] !p-3 ${winner === n.id ? "outline-4 outline-accent" : ""}`}>
                <RemoveButton label={`Remove nominee ${i + 1}`} onClick={() => {
                  // A photo that belongs to the saved vote is kept until the new vote is presented.
                  if (n.photo && !saved?.nominees.some((k) => k.photo === n.photo)) void deleteMedia(n.photo);
                  setNominees((x) => x.filter((y) => y.id !== n.id));
                  if (winner === n.id) setWinner("");
                }} />
                {n.photo ? <Photo thumb id={n.photo} alt={n.title || `Nominee ${i + 1}`} className="aspect-square w-full object-cover" /> : <div className="h-11" />}
                <div className="mt-3 grid gap-3">
                  <Field label="Nominee title" maxLength={80} value={n.title} onChange={(v) => setNominees((x) => x.map((y) => (y.id === n.id ? { ...y, title: v } : y)))} />
                  <button className="choice text-center font-semibold" aria-pressed={winner === n.id} onClick={() => { setWinner(n.id); sfx.flick(); }}>
                    {winner === n.id ? <span className="inline-flex items-center gap-2"><Check size={19} aria-hidden /> The winner</span> : "Crown this one"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid gap-5">
            <Field area label="Why this one? (optional)" value={why} onChange={setWhy} maxLength={600} />
            <button className="btn" disabled={!ready} onClick={present}>Present the award</button>
            {!ready && <p className="text-soft">{chosen ? "The winner needs a title or a photo." : "Crown a winner first."}</p>}
          </div>
        </>
      )}
      {!saved && next && <Link className="btn btn-bare mt-6" href={`/awards/${next.id}`}>Skip this category</Link>}
      {reveal && <Reveal cat={cat} result={reveal} onDone={() => { setReveal(null); setEditing(false); window.scrollTo({ top: 0 }); }} />}
    </Room>
  );
}

export function Award({ id }: { id: string }) {
  return <Guard chapter="awards"><Ballot cat={byId.get(id)!} /></Guard>;
}

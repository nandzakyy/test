"use client";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { FileDown, Send } from "lucide-react";
import { Room } from "@/components/ui";
import { sealDraft } from "@/lib/content";
import { openEnvelope, packEnvelope } from "@/lib/envelope";
import { clearMedia } from "@/lib/photos";
import { shareFile } from "@/lib/share";
import { sfx } from "@/lib/sound";
import { initialData, plural, useStore } from "@/lib/store";
import { NAMES, other } from "@/lib/types";

export default function EnvelopePage() {
  const s = useStore();
  const router = useRouter();
  const pick = useId();
  const me = s.role;
  const them = other(me);
  const [withMedia, setWithMedia] = useState(true);
  const [ready, setReady] = useState<Blob | null>(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState(false);
  const inside = [
    [s.memories.filter((m) => m.by === me).length, "memory", "memories"],
    [Object.keys(s.awards[me]).length, "award", "awards"],
    [s.destinations.filter((d) => d.by === me).length, "place", "places"],
  ].filter(([n]) => n).map(([n, one, many]) => plural(n as number, one as string, many as string));

  async function seal() {
    setBusy("Sealing the envelope…");
    setNote("");
    try {
      setReady(await packEnvelope(s, withMedia, me === "ananda" ? await sealDraft(s.draft) : undefined));
    } catch {
      setNote("The envelope couldn't be sealed. Try again without photos.");
    }
    setBusy("");
  }

  async function receive(f?: File) {
    if (!f) return;
    setBusy("Opening the envelope…");
    setNote("");
    try {
      const e = await openEnvelope(f);
      sfx.right();
      setNote(e.from === me ? "Your own envelope is open. Everything in it is back on this phone."
        : `${NAMES[e.from]}'s envelope is open: ${plural(e.memories.length, "memory", "memories")}, ${plural(Object.keys(e.awards).length, "award")} and ${plural(e.destinations.length, "place")}.`);
    } catch (e) {
      setNote(e instanceof DOMException && e.name === "QuotaExceededError" ? "This phone has no space left for the photos inside. Free some space, then open it again."
        : e instanceof Error && e.message.startsWith("This file") ? e.message : "The envelope couldn't be opened. Ask for it to be sent again as a document.");
    }
    setBusy("");
  }

  return (
    <Room world="surabaya" back={{ href: "/hq", label: "Cabinet" }}>
      <h1 className="text-6xl">Swap envelopes</h1>
      <p className="mt-4 text-lg">Your photos and words live only on this phone. To let {NAMES[them]} see them, seal them in an envelope and send it yourself.</p>

      <section className="panel mt-7">
        <h2 className="text-3xl">Send yours</h2>
        <p className="mt-2">{inside.length ? `Inside: ${inside.join(", ")}, and anything you wrote for Surabaya and 2027.` : "Yours is nearly empty. Add a memory, an award or a place first."}</p>
        <label className="my-4 flex min-h-11 items-start gap-3">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-[var(--accent)]" checked={withMedia} onChange={(e) => { setWithMedia(e.target.checked); setReady(null); }} />
          <span>Include photos and voice notes. Whoever has the file can see them, so send it only to {NAMES[them]}.</span>
        </label>
        {ready ? (
          <button className="btn w-full" onClick={async () => { const how = await shareFile(ready, `amplop-${me}.txt`, `Envelope from ${NAMES[me]}`); if (how === "saved") setNote("The envelope is in your downloads. Attach it in WhatsApp as a document."); }}>
            <Send size={19} aria-hidden /> Send the envelope ({(ready.size / 1e6).toFixed(1)} MB)
          </button>
        ) : <button className="btn w-full" disabled={!!busy} onClick={() => void seal()}>Seal my envelope</button>}
      </section>

      <section className="panel mt-5">
        <h2 className="text-3xl">Open {NAMES[them]}&apos;s</h2>
        <p className="mt-2 mb-4">Save the file named amplop-{them}.txt from WhatsApp, then choose it here. {s.receivedFrom[them] ? "A newer envelope replaces the last one." : ""}</p>
        <input id={pick} type="file" accept=".txt,.json,text/plain" className="peer sr-only" disabled={!!busy} onChange={(e) => { const f = e.target.files?.[0]; void receive(f).finally(() => { e.target.value = ""; }); }} />
        <label htmlFor={pick} className="btn btn-line w-full peer-focus-visible:outline-3"><FileDown size={19} aria-hidden /> Choose the envelope</label>
      </section>
      <p role="status" className="mt-5 text-lg font-semibold empty:hidden">{busy || note}</p>

      <section className="mt-12 border-t-2 border-line pt-5">
        <h2 className="text-2xl">This phone&apos;s copy</h2>
        <p className="mt-2">If you clear your browser data, everything here goes with it. A sealed envelope is also your backup: open your own to bring it all back. Mission progress isn&apos;t included.</p>
        <button className="btn btn-bare mt-3" onClick={async () => {
          if (!confirm) return setConfirm(true);
          await clearMedia();
          s.patch({ ...initialData, role: me, draft: s.draft, content: s.content, hasContent: s.hasContent });
          router.push(me === "ananda" ? "/ruang-sutradara" : "/");
        }}>{confirm ? "Tap again to erase every photo, word and vote" : "Erase my adventure from this phone"}</button>
      </section>
    </Room>
  );
}

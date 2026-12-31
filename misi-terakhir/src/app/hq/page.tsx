"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Mail } from "lucide-react";
import { Leaf, Pad } from "@/components/Calendar";
import { PhotoPicker } from "@/components/photo";
import { Field, Room, Sheet } from "@/components/ui";
import { sfx } from "@/lib/sound";
import { chapters, newId, plural, useStore, type Chapter, type ChapterId } from "@/lib/store";
import { countdown, leaf, UNLOCK_AT, useNow } from "@/lib/time";
import { NAMES, other } from "@/lib/types";

const DRAWERS: Record<ChapterId, { title: string; href: string; tab: string; next: string }> = {
  missions: { title: "The locked memories", href: "/missions", tab: "#d9d2e6", next: "Some memories from this year are locked. Open the first drawer." },
  archive: { title: "Memory archive", href: "/archive", tab: "#ff6a4d", next: "The darkroom is open. Develop a memory of your own." },
  awards: { title: "The 2026 Awards", href: "/awards", tab: "#a02a45", next: "Velvet, a stage, and one judge. They're waiting for you." },
  surabaya: { title: "Next destination", href: "/surabaya", tab: "#7fd0e0", next: "We have collected enough memories. Open the drawer that smells like the sea." },
  finale: { title: "The last page", href: "/finale", tab: "#ffcf5c", next: "One page is left on this calendar." },
};

function DayMachine({ onClose }: { onClose: () => void }) {
  const { role, putMemory } = useStore();
  const [n, setN] = useState(() => 1 + Math.floor(Math.random() * 364));
  const [photos, setPhotos] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const d = new Date(Date.UTC(2026, 0, n));
  const date: [number, number, number] = [2026, d.getUTCMonth() + 1, d.getUTCDate()];
  const l = leaf(...date);
  const name = `${l.weekday}, ${l.day} ${l.month} 2026`;
  return (
    <Sheet title="The day machine" onClose={onClose}>
      <p className="mb-4">You held on long enough for the calendar to slip. It landed on a day from this year. Is there anything from it on your phone?</p>
      <div className="mx-auto w-52"><Pad><Leaf date={date} numeral={<span className="text-[8rem]">{l.day}</span>} /></Pad></div>
      <div className="mt-6 grid gap-4">
        {saved ? <p role="status" className="font-semibold">{name} is in the archive now.</p> : (
          <>
            <PhotoPicker label={photos.length ? "Add another photo" : "Look in my gallery"} multiple onPick={(ids) => setPhotos((p) => [...p, ...ids])} />
            {photos.length > 0 && <p>{plural(photos.length, "photo")} chosen.</p>}
            <Field label="What happened that day?" area value={text} onChange={setText} />
            <button className="btn" disabled={!photos.length && !text.trim()} onClick={() => {
              putMemory({ id: newId(), by: role, promptId: `day-${n}`, title: name, text: text.trim(), photos: photos.map((id) => ({ id, caption: "" })), favourite: false, source: "day", at: Date.now() });
              setSaved(true);
              sfx.right();
            }}>Keep this day</button>
          </>
        )}
        <button className="btn btn-line" onClick={() => { sfx.flick(); setN(1 + Math.floor(Math.random() * 364)); setPhotos([]); setText(""); setSaved(false); }}>Try another day</button>
      </div>
    </Sheet>
  );
}

function Drawer({ c }: { c: Chapter }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const d = DRAWERS[c.id];
  return (
    <li>
      <button className={`drawer ${c.open ? "is-open" : "is-locked"}`} style={{ "--tab": d.tab } as React.CSSProperties}
        onClick={() => {
          if (c.open) {
            sfx.drawer();
            router.push(d.href);
          } else {
            sfx.wrong();
            setNote(`${c.note}.`);
          }
        }}>
        <span className="folders" aria-hidden><i /><i /><i /></span>
        <span className="face">
          <span className="label">
            <span className="block font-display text-[1.4rem] leading-tight">{d.title}</span>
            <span className="block text-[0.9375rem]">{c.open ? c.note : "Locked"}</span>
          </span>
          <span className="pull" aria-hidden />
        </span>
      </button>
      <p role="status" className="px-1 pt-2 text-[0.9375rem] empty:hidden">{!c.open && note}</p>
    </li>
  );
}

export default function Headquarters() {
  const s = useStore();
  const now = useNow();
  const [machine, setMachine] = useState(false);
  const [secret, setSecret] = useState(false);
  const taps = useRef(0);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  const router = useRouter();
  const list = chapters(s, now, UNLOCK_AT);
  const next = list.find((c) => c.open && !c.done);
  const left = countdown(UNLOCK_AT - now);
  const after = now >= UNLOCK_AT;
  const them = NAMES[other(s.role)];

  useEffect(() => {
    if (!s.accepted && s.role === "zahra") router.replace("/");
  }, [s.accepted, s.role, router]);

  const startHold = () => {
    clearTimeout(hold.current);
    hold.current = setTimeout(() => {
      navigator.vibrate?.(40);
      sfx.tear();
      s.discover("day-machine");
      setMachine(true);
    }, 1400);
  };
  const stopHold = () => clearTimeout(hold.current);

  return (
    <Room world="cabinet" wide>
      <div className="desk">
        <section className="mx-auto w-full max-w-96" aria-label="Today">
          <h1 className="sr-only">Mission headquarters</h1>
          <Pad>
            <Leaf date={after ? [2027, 1, 1] : [2026, 12, 31]} numeral={
              <button className="block w-full select-none" style={{ WebkitTouchCallout: "none" }} aria-label={after ? "1. Hold to slip the calendar" : "31. Hold to slip the calendar"}
                onPointerDown={startHold} onPointerUp={stopHold} onPointerLeave={stopHold} onPointerCancel={stopHold}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.repeat) startHold(); }} onKeyUp={stopHold} onContextMenu={(e) => e.preventDefault()}>
                {after ? 1 : 31}
              </button>}>
              <p className="mt-3 text-lg font-semibold">{next ? DRAWERS[next.id].next : "Every drawer is open. Wander."}</p>
              {s.content.hqNote && <p className="mt-2 font-hand text-lg leading-snug">{s.content.hqNote}</p>}
              <div className="mt-3 flex items-end justify-between gap-3">
                <p className="tabular-nums">{after ? "2026 is a memory now." : `${left.d ? `${left.d}d ` : ""}${left.h}h ${String(left.m).padStart(2, "0")}m ${String(left.s).padStart(2, "0")}s until 2027`}</p>
                <button className="stamp -mb-1 text-base" aria-label={`Agent ${s.missionCode || "A-0001"}`} onClick={() => {
                  sfx.stamp();
                  if (++taps.current >= 7) {
                    taps.current = 0;
                    s.discover("stamp");
                    setSecret(true);
                  }
                }}>{s.missionCode || "A-0001"}</button>
              </div>
            </Leaf>
          </Pad>
        </section>
        <section className="mt-9 lg:mt-0" aria-label="Chapters">
          <ol className="grid gap-3">{list.map((c) => <Drawer key={c.id} c={c} />)}</ol>
          <div className="mt-6 grid gap-1">
            <Link className="btn btn-line" href="/envelope"><Mail size={20} aria-hidden /> Swap envelopes with {them}</Link>
            {Object.keys(s.awards[s.role]).length > 0 && <Link className="btn btn-bare" href="/hall">Our 2026 Hall of Fame</Link>}
            {s.role === "ananda" && <Link className="btn btn-bare" href="/ruang-sutradara">Director&apos;s room</Link>}
          </div>
          <p className="mt-4 text-center text-soft">
            {s.discoveries.length >= 5 ? "You found all five hidden things. The cabinet has no secrets left." : s.discoveries.length ? `${plural(s.discoveries.length, "hidden thing")} found. There are more.` : "Not everything in this cabinet has a label."}
          </p>
        </section>
      </div>
      {machine && <DayMachine onClose={() => setMachine(false)} />}
      {secret && (
        <Sheet title="You kept stamping" onClose={() => setSecret(false)}>
          <p className="font-hand text-xl leading-relaxed">{s.content.secret || "Seven stamps on one form. Nobody checks this paperwork except you, which is exactly why you were hired."}</p>
        </Sheet>
      )}
    </Room>
  );
}

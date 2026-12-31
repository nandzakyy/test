"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Confetti } from "@/components/Confetti";
import { Guard } from "@/components/Guard";
import { Leaf, Pad, TearLeaf } from "@/components/Calendar";
import { Field, Room } from "@/components/ui";
import { buildLetter } from "@/lib/letter";
import { sfx } from "@/lib/sound";
import { plural, useStore } from "@/lib/store";
import { BULAN, countdown, UNLOCK_AT, useNow } from "@/lib/time";
import { NAMES, other } from "@/lib/types";

function HoldToOpen({ onOpen }: { onOpen: () => void }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const start = () => {
    clearTimeout(timer.current);
    setHolding(true);
    timer.current = setTimeout(onOpen, 3000);
  };
  const stop = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button className="btn btn-line relative w-full overflow-hidden" style={{ WebkitTouchCallout: "none", touchAction: "none" }}
      onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) start(); }} onKeyUp={stop} onBlur={stop}>
      <span className="absolute inset-0 origin-left bg-accent/45" style={{ transform: `scaleX(${holding ? 1 : 0})`, transition: `transform ${holding ? 3 : 0.3}s linear` }} aria-hidden />
      <span className="relative">{holding ? "Keep holding…" : "Hold for three seconds to open it now"}</span>
    </button>
  );
}

function BackOfThePage() {
  const [turned, setTurned] = useState(false);
  const discover = useStore((s) => s.discover);
  return (
    <section className="mt-16">
      <button className="block w-full text-left" style={{ perspective: 1200 }} aria-label={turned ? "Turn the torn page to the front" : "The torn page. Turn it over"}
        onClick={() => { sfx.flick(); setTurned((t) => !t); discover("backside"); }}>
        <motion.span className="relative block" style={{ transformStyle: "preserve-3d" }} initial={false} animate={{ rotateY: turned ? 180 : 0, rotate: turned ? 0 : -4 }} transition={{ duration: 0.8 }}>
          <span className="torn block" style={{ backfaceVisibility: "hidden" }}><Leaf date={[2026, 12, 31]} /></span>
          <span className="torn absolute inset-0 grid content-center overflow-hidden bg-[#dcdfd7] p-6 text-ink" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }} aria-hidden={!turned}>
            <span className="font-hand text-[1.45rem] leading-snug">People tear these off and throw them away. Keep this one.<br /><br />On this day we were still here, and we still had plans.</span>
          </span>
        </motion.span>
      </button>
      <p className="mt-5">{turned ? "" : "The torn page is still on the floor."}</p>
    </section>
  );
}

function TwelveLeaves() {
  const { role, wishes, patch } = useStore();
  const [month, setMonth] = useState(1);
  const them = other(role);
  const mine = wishes[role];
  return (
    <section className="mt-16">
      <h2 className="text-5xl">Twelve empty leaves</h2>
      <p className="mt-3 mb-5 text-lg">2027 has nothing on it yet. Give each month one thing you want us to do.</p>
      <div className="mb-5 grid grid-cols-4 gap-2" role="group" aria-label="Month">
        {BULAN.map((b, i) => (
          <button key={b} className="relative min-h-14 bg-paper text-center text-ink shadow-[inset_0_0.45rem_0_#c8232c] aria-pressed:outline-3 aria-pressed:outline-accent" aria-pressed={month === i + 1} aria-label={`${b}${mine[i + 1] ? ", filled in" : ""}`} onClick={() => { sfx.flick(); setMonth(i + 1); }}>
            <span className="block pt-2 font-display text-xl">{b.slice(0, 3)}</span>
            {mine[i + 1] && <span className="absolute right-1.5 bottom-1.5 h-2 w-2 rounded-full bg-holiday" aria-hidden />}
          </button>
        ))}
      </div>
      <Field key={month} label={`In ${BULAN[month - 1]} 2027 I want us to…`} maxLength={300} value={mine[month] ?? ""} onChange={(v) => patch({ wishes: { ...wishes, [role]: { ...mine, [month]: v } } })} />
      {wishes[them][month] && <p className="panel mt-3">{NAMES[them]} wrote: {wishes[them][month]}</p>}
    </section>
  );
}

function Morning({ celebrate, onReplay }: { celebrate: boolean; onReplay: () => void }) {
  const s = useStore();
  const letter = buildLetter(s);
  const awards = Object.keys(s.awards.zahra).length + Object.keys(s.awards.ananda).length;
  return (
    <Room world="morning" back={{ href: "/hq", label: "Cabinet" }}>
      {celebrate && <Confetti colors={["#e9ebe6", "#c8232c", "#1f4a3f", "#ffffff"]} />}
      <motion.div initial={celebrate ? { scale: 1.06 } : false} animate={{ scale: 1 }} transition={{ duration: 1.6 }} className="mx-auto max-w-80"><Pad><Leaf date={[2027, 1, 1]} /></Pad></motion.div>
      <h1 className="mt-12 text-6xl">Selamat tahun baru.</h1>
      <article className="mt-7 space-y-5 text-[1.1875rem] leading-relaxed">
        {letter.map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
      </article>
      <div className="mt-10 grid gap-3">
        {awards > 0 && <Link className="btn" href="/hall">Our 2026 Hall of Fame</Link>}
        <Link className="btn btn-line" href="/surabaya">{s.destinations.length ? `Surabaya: ${plural(s.destinations.length, "place")} waiting` : "Start our Surabaya map"}</Link>
        {s.memories.length > 0 && <Link className="btn btn-line" href="/archive">The memory archive</Link>}
      </div>
      <BackOfThePage />
      <TwelveLeaves />
      <p className="mt-16 text-lg">Mission complete. Every drawer stays open from now on.</p>
      <button className="btn btn-bare mt-2" onClick={onReplay}>Tear the page again</button>
    </Room>
  );
}

function Finale() {
  const s = useStore();
  const now = useNow();
  const [phase, setPhase] = useState<"wait" | "fresh" | "seen">(s.finaleOpened ? "seen" : "wait");
  const [early, setEarly] = useState(false);
  const left = UNLOCK_AT - now;
  const ready = left <= 0 || early;
  const t = countdown(left);
  const lastMinute = left > 0 && left <= 60_000;
  const chimed = useRef(ready);

  useEffect(() => {
    if (ready && !chimed.current) {
      chimed.current = true;
      sfx.bell(3);
      navigator.vibrate?.([200, 100, 200]);
    }
  }, [ready]);

  if (phase !== "wait") return <Morning celebrate={phase === "fresh"} onReplay={() => { setEarly(true); setPhase("wait"); window.scrollTo({ top: 0 }); }} />;

  return (
    <Room world="midnight" back={{ href: "/hq", label: "Cabinet" }}>
      <div className="split">
        <div className={`mx-auto w-full max-w-88 ${ready ? "mb-28" : ""}`}>
          <Pad>
            {ready ? (
              <div className="relative">
                <div className="absolute inset-0 overflow-hidden"><Leaf date={[2027, 1, 1]} /></div>
                <TearLeaf onTear={() => { s.patch({ finaleOpened: s.finaleOpened ?? Date.now() }); sfx.fanfare(); setPhase("fresh"); window.scrollTo({ top: 0 }); }}>
                  <Leaf date={[2026, 12, 31]} />
                </TearLeaf>
              </div>
            ) : <Leaf date={[2026, 12, 31]} numeral={lastMinute ? <span aria-live="off">{t.s}</span> : undefined} />}
          </Pad>
        </div>
        <div className={ready ? "" : "mt-9"}>
          {ready ? (
            <>
              <h1 className="text-5xl">It&apos;s time. Pull the page down.</h1>
              <p className="mt-3 text-lg text-soft">You&apos;re the one who gets to end this year.</p>
            </>
          ) : (
            <>
              <h1 className="text-5xl">{lastMinute ? "Don't look away." : "One page left"}</h1>
              <p className="mt-5 font-display text-[clamp(2.6rem,13vw,4.5rem)] leading-none tabular-nums" role="timer">
                {t.d > 0 && `${t.d}d `}{String(t.h).padStart(2, "0")}:{String(t.m).padStart(2, "0")}:{String(t.s).padStart(2, "0")}
              </p>
              <p className="mt-4 mb-7 text-lg">At midnight in Jakarta this page comes loose. You can leave and come back. It will wait for you, tonight or any day after.</p>
              <HoldToOpen onOpen={() => setEarly(true)} />
            </>
          )}
        </div>
      </div>
    </Room>
  );
}

export default function Page() {
  return <Guard chapter="finale"><Finale /></Guard>;
}

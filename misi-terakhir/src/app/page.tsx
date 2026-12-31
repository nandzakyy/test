"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { Leaf, Pad } from "@/components/Calendar";
import { SoundButton } from "@/components/ui";
import { activeMissions, decodeContent } from "@/lib/content";
import { sfx } from "@/lib/sound";
import { plural, useStore } from "@/lib/store";

const LAST = 365;
const LINES: [number, string][] = [
  [0, "Initializing memory archive…"],
  [130, "Searching for unfinished memories…"],
  [290, "Something is still in here."],
];

function dayOfYear(n: number): [number, number, number] {
  const d = new Date(Date.UTC(2026, 0, n));
  return [2026, d.getUTCMonth() + 1, d.getUTCDate()];
}

/** The invite link carries Ananda's words after the #, which browsers never send to a server. */
function useInvite() {
  const patch = useStore((s) => s.patch);
  const [problem, setProblem] = useState(false);
  useEffect(() => {
    const read = () => {
      const m = window.location.hash.match(/^#m=([\w-]+)$/);
      if (!m) return;
      decodeContent(m[1]).then(
        (content) => {
          patch({ content, hasContent: true });
          history.replaceState(null, "", window.location.pathname);
        },
        () => setProblem(true),
      );
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [patch]);
  return problem;
}

export default function Invitation() {
  const router = useRouter();
  const still = useReducedMotion();
  const s = useStore();
  const broken = useInvite();
  const [day, setDay] = useState(1);
  const [stamped, setStamped] = useState(false);
  const flicks = useRef(0);
  const done = still || day >= LAST;
  const shown = done ? LAST : day;

  useEffect(() => {
    if (still) return;
    let raf = 0;
    let start = 0;
    const run = (t: number) => {
      start ||= t;
      const k = Math.min(1, (t - start) / 6200);
      // The year starts slowly, rushes, and lands hard on its last day.
      const eased = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      setDay(Math.max(1, Math.round(eased * LAST)));
      if (++flicks.current % 6 === 0 && k < 1) sfx.flick();
      if (k < 1) raf = requestAnimationFrame(run);
    };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, [still]);

  function accept() {
    if (stamped) return;
    setStamped(true);
    sfx.stamp();
    navigator.vibrate?.(60);
    if (!s.accepted) {
      const n = crypto.getRandomValues(new Uint16Array(1))[0] % 9000;
      s.patch({ accepted: Date.now(), missionCode: `Z-${1000 + n}` });
    }
    setTimeout(() => router.push("/hq"), still ? 200 : 1100);
  }

  const count = activeMissions(s.content).length;
  return (
    <main className="room" data-world="midnight">
      <div className="column split flex min-h-[calc(100dvh-4.5rem)] flex-col">
        <div className="mx-auto w-full max-w-64 pt-0">
          <div className="mb-1 flex h-11 items-center justify-end"><SoundButton /></div>
          <Pad><Leaf date={dayOfYear(shown)} /></Pad>
        </div>
        <div className="mt-7 flex-1">
          {!done ? (
            <div role="status">
              {LINES.filter(([at]) => shown >= at).map(([, t]) => <p key={t} className="text-lg">{t}</p>)}
              <span className="mt-2 block h-5 w-2.5 animate-pulse bg-accent" aria-hidden />
              <button className="btn btn-bare -ml-1 mt-5 block" onClick={() => setDay(LAST)}>Skip to December</button>
            </div>
          ) : (
            <div className="relative">
              <p className="mb-3 text-lg">{plural(count, "classified memory", "classified memories")} detected. An invitation has been issued to Zahra.</p>
              <h1 className="text-[clamp(2.9rem,14vw,5.5rem)]">Misi Terakhir 2026</h1>
              <p className="mt-3 text-soft">One last mission before the year becomes a memory.</p>
              {broken && <p role="alert" className="panel mt-4">The invite link is incomplete. Ask Ananda to send it again, then open the new one.</p>}
              <button className="btn mt-5 w-full" onClick={accept}>{s.accepted ? "Return to the mission" : "Accept the mission"}</button>
              {stamped && <span className="stamp hit absolute top-16 right-0 text-4xl !mix-blend-normal" style={{ "--stamp": "#ff7a6b" } as React.CSSProperties}>Diterima</span>}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

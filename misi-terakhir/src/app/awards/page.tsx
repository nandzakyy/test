"use client";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { Guard } from "@/components/Guard";
import { Room } from "@/components/ui";
import { ACTS, HIDDEN_AFTER, inAct, nextCategory, SHORT_PROGRAMME } from "@/data/awards";
import { ACT_COLORS, winnerOf } from "@/lib/certificate";
import { useStore } from "@/lib/store";
import { NAMES, other } from "@/lib/types";

function Programme() {
  const s = useStore();
  const mine = s.awards[s.role];
  const theirs = s.awards[other(s.role)];
  const count = Object.keys(mine).length;
  const next = nextCategory(mine);
  const short = SHORT_PROGRAMME.filter((id) => mine[id]).length;
  return (
    <Room world="velvet" back={{ href: "/hq", label: "Cabinet" }}>
      <header className="py-6">
        <h1 className="text-[clamp(4rem,21vw,7.5rem)] !leading-[0.86]">The 2026 Awards</h1>
        <p className="mt-6 text-lg">Tonight&apos;s jury has one member: {NAMES[s.role]}. You bring the nominees from your own gallery, you pick the winners, and nobody may appeal.</p>
        {next && (
          <Link className="btn mt-6 w-full" href={`/awards/${next.id}`}>
            {count ? "Present the next award" : "Open the ceremony"}
          </Link>
        )}
        <p className="mt-3 text-soft">
          {short < SHORT_PROGRAMME.length ? `The short programme is seven awards, one from each act. ${short} of 7 presented.` : "The short programme is complete. Keep going as long as you like, or close with the Hall of Fame."}
        </p>
        {count > 0 && <Link className="btn btn-line mt-4 w-full" href="/hall">Walk through the Hall of Fame</Link>}
      </header>

      {ACTS.filter((a) => a.id !== "hidden" || count >= HIDDEN_AFTER).map((act) => {
        const list = inAct(act.id);
        const done = list.filter((c) => mine[c.id]).length;
        return (
          <details key={act.id} className="group border-t-2 border-line" open={act.id === "hidden" || undefined}>
            <summary className="flex min-h-16 list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
              <span className="h-10 w-3 shrink-0" style={{ background: ACT_COLORS[act.id].bg }} aria-hidden />
              <span className="flex-1 font-display text-[1.7rem] leading-tight">{act.title}</span>
              <span className="tabular-nums text-soft">{done} of {list.length}</span>
            </summary>
            <p className="mb-2 text-soft">{act.intro}</p>
            <ul className="mb-4">
              {list.map((c) => {
                const w = winnerOf(mine[c.id]);
                return (
                  <li key={c.id}>
                    <Link href={`/awards/${c.id}`} className="flex min-h-12 items-center justify-between gap-4 py-2">
                      <span>
                        <span className="block font-semibold">{c.name}</span>
                        {w ? <span className="block text-accent">{w.title || "Winner chosen"}</span>
                          : theirs[c.id] ? <span className="block text-soft">{NAMES[other(s.role)]} has voted. Sealed until you do.</span>
                            : c.duo && <span className="block text-soft">Both of you vote</span>}
                      </span>
                      {w && <Trophy className="shrink-0 text-accent" size={20} aria-label="Presented" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
      {count < HIDDEN_AFTER && <p className="border-t-2 border-line pt-4 text-soft">There is a blank page at the back of this programme.</p>}
    </Room>
  );
}

export default function Page() {
  return <Guard chapter="awards"><Programme /></Guard>;
}

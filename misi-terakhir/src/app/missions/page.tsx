"use client";
import Link from "next/link";
import { useState } from "react";
import { Lock } from "lucide-react";
import { Guard } from "@/components/Guard";
import { Room } from "@/components/ui";
import { MISSIONS } from "@/data/missions";
import { activeMissions } from "@/lib/content";
import { useStore } from "@/lib/store";

function Files() {
  const { content, hasContent, recovered } = useStore();
  const active = activeMissions(content);
  const got = active.filter((m) => recovered[m]).length;
  // The live code needs Ananda's seed, which arrives with the invite link.
  const extra = hasContent && got === active.length;
  const [opened] = useState(() => Date.now());
  return (
    <Room world="casefile" back={{ href: "/hq", label: "Cabinet" }}>
      <h1 className="text-6xl">The locked memories</h1>
      <p className="mt-4 mb-7 text-lg">
        {extra ? "Every file on the list is recovered. Which makes the one below hard to explain." : "Each file sends you somewhere else on your phone. Find what's hidden there, then come back with the answer. Any order works."}
      </p>
      <ul className="grid gap-5">
        {[...active, ...(extra ? (["twin"] as const) : [])].map((id) => (
          <li key={id}>
            <Link href={`/missions/${id}`} className="carbon block">
              <span className="flex items-start justify-between gap-3">
                <span>
                  <span className="block font-display text-[1.7rem] leading-tight">{MISSIONS[id].title}</span>
                  <span className="mt-1 block">{MISSIONS[id].where}</span>
                </span>
                {recovered[id]
                  ? <span className={`stamp shrink-0 text-lg ${opened - recovered[id] < 8000 ? "hit" : ""}`}>Recovered</span>
                  : <Lock className="mt-1 shrink-0" size={24} aria-label="Locked" />}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Room>
  );
}

export default function Page() {
  return <Guard chapter="missions"><Files /></Guard>;
}

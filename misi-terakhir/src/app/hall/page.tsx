"use client";
import Link from "next/link";
import { useState } from "react";
import { Download } from "lucide-react";
import { Guard } from "@/components/Guard";
import { Room } from "@/components/ui";
import { Winner } from "@/components/Winner";
import { ACTS, CATEGORIES, inAct } from "@/data/awards";
import { awardStats, hallOfFamePdf, sameWinner } from "@/lib/certificate";
import { shareFile } from "@/lib/share";
import { plural, useStore } from "@/lib/store";
import { NAMES, other } from "@/lib/types";

function Hall() {
  const s = useStore();
  const [progress, setProgress] = useState("");
  const [file, setFile] = useState<Blob | null>(null);
  const me = s.role;
  const them = other(me);
  const st = awardStats(s, me);
  const both = CATEGORIES.filter((c) => s.awards[me][c.id] && s.awards[them][c.id]);

  async function make() {
    try {
      setProgress("Setting the first page…");
      setFile(await hallOfFamePdf(s, (n, t) => setProgress(`Printed ${n} of ${t} certificates…`)));
      setProgress("The book is ready.");
    } catch {
      setProgress("The PDF couldn't be made. Close other tabs to free memory, then try again.");
    }
  }

  if (!st.presented) {
    return (
      <Room world="velvet" back={{ href: "/awards", label: "Programme" }}>
        <h1 className="text-6xl">The hall is empty</h1>
        <p className="my-5 text-lg">Winners hang here once you&apos;ve presented an award.</p>
        <Link className="btn" href="/awards">Go to the ceremony</Link>
      </Room>
    );
  }

  return (
    <Room world="velvet" back={{ href: "/awards", label: "Programme" }}>
      <h1 className="py-5 text-[clamp(4rem,20vw,7rem)] !leading-[0.88]">Our 2026 Hall of Fame</h1>
      <div className="space-y-2 font-display text-[1.7rem] leading-tight text-accent">
        <p>{plural(st.presented, "award")} presented from {plural(st.nominated, "nominee")}.</p>
        {st.busiest && <p>The busiest act was {st.busiest}.</p>}
        {st.hardest && <p>{st.hardest} was the hardest to judge.</p>}
        {st.compared > 0 && <p>You two agreed on {st.matches} of {st.compared}.</p>}
      </div>

      <div className="mt-7">
        {file ? <button className="btn w-full" onClick={() => void shareFile(file, "hall-of-fame-2026.pdf", "Our 2026 Hall of Fame")}><Download size={19} aria-hidden /> Save or share the PDF</button>
          : <button className="btn w-full" disabled={!!progress && !progress.startsWith("The PDF")} onClick={() => void make()}>Bind it into a PDF</button>}
        <p role="status" className="mt-2 text-soft">{progress || "The PDF is made on this phone. Nothing is uploaded."}</p>
      </div>

      {both.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-2 text-4xl">Same memory, different perspectives</h2>
          <p className="mb-5 text-soft">Categories you both judged, side by side.</p>
          {both.map((c) => (
            <div key={c.id} className="mb-8">
              <p className="mb-2 font-semibold">{sameWinner(s, c.id) ? "Unanimous" : "The jury is split"}</p>
              <div className="reel">
                {[me, them].map((p) => (
                  <div key={p} className="w-[min(80vw,22rem)]"><p className="mb-1 font-display text-2xl">{NAMES[p]}</p><Winner cat={c} result={s.awards[p][c.id]} heading="h3" /></div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {ACTS.map((a) => {
        const list = inAct(a.id).filter((c) => s.awards[me][c.id]);
        return list.length > 0 && (
          <section key={a.id} className="mt-12">
            <h2 className="mb-4 text-4xl">{a.title}</h2>
            <div className="grid gap-6">{list.map((c) => <Winner key={c.id} cat={c} result={s.awards[me][c.id]} heading="h3" />)}</div>
          </section>
        );
      })}
    </Room>
  );
}

export default function Page() {
  return <Guard chapter="awards"><Hall /></Guard>;
}

"use client";
import type { Category } from "@/data/awards";
import { winnerOf } from "@/lib/certificate";
import type { AwardResult } from "@/lib/types";
import { Photo } from "./photo";

/** The winner, staged in the style of its act. */
export function Winner({ cat, result, heading: H = "h2" }: { cat: Category; result: AwardResult; heading?: "h1" | "h2" | "h3" }) {
  const w = winnerOf(result);
  if (!w) return null;
  const rest = result.nominees.filter((n) => n.id !== w.id && n.title);
  return (
    <article className={`win win-${cat.act} ${w.photo ? "stage-land" : ""}`}>
      {w.photo && <div className="frame relative"><Photo id={w.photo} alt={w.title || "The winning photo"} className="win-photo" /></div>}
      <div className="relative px-5 pt-6 pb-8">
        <p className="font-semibold">{cat.name}</p>
        <H className={`mt-2 break-words ${w.photo ? "text-[clamp(2.6rem,12vw,4.5rem)]" : "py-6 text-[clamp(3.6rem,18vw,7rem)] !leading-[0.92]"}`}>{w.title || "This one"}</H>
        {result.why && <p className="mt-4 whitespace-pre-line text-lg">{result.why}</p>}
        {rest.length > 0 && <p className="mt-4 opacity-90">Also nominated: {rest.map((n) => n.title).join(", ")}</p>}
      </div>
    </article>
  );
}

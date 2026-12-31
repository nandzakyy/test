"use client";
import { useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { sfx } from "@/lib/sound";
import { Photo } from "./photo";

// Prints stay developed until the page is reloaded.
const developed = new Set<string>();

/** Hold a blank sheet and the photo comes up, the way it does in a tray. */
export function Print({ id, caption, className = "" }: { id: string; caption: string; className?: string }) {
  const [state, setState] = useState<"dry" | "wet" | "done">(developed.has(id) ? "done" : "dry");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const still = useReducedMotion();

  const finish = () => {
    developed.add(id);
    setState("done");
    sfx.shutter();
    navigator.vibrate?.(25);
  };
  const down = () => {
    if (state === "done") return;
    if (still) return finish();
    setState("wet");
    clearTimeout(timer.current);
    timer.current = setTimeout(finish, 1500);
  };
  const up = () => {
    clearTimeout(timer.current);
    setState((s) => (s === "wet" ? "dry" : s));
  };

  return (
    <figure className={`print ${className}`} data-state={state} onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}>
      <div className="relative overflow-hidden">
        <Photo id={id} alt={caption || "A photo from your archive"} className="emulsion aspect-square w-full object-cover" />
        {state !== "done" && (
          <button className="absolute inset-0 grid place-items-center text-lg font-semibold text-[#3d0a0c]" onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") finish(); }}>
            {state === "wet" ? "Keep holding…" : "Hold to develop"}
          </button>
        )}
      </div>
      <figcaption className="min-h-10 px-1 py-2 font-hand text-lg leading-tight">{caption}</figcaption>
    </figure>
  );
}

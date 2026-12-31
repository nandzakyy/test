"use client";
import Link from "next/link";
import { Lock } from "lucide-react";
import { chapters, useStore, type ChapterId } from "@/lib/store";
import { UNLOCK_AT, useNow } from "@/lib/time";
import { Room } from "./ui";

/** Typing a chapter's address doesn't skip the story. */
export function Guard({ chapter, children }: { chapter: ChapterId; children: React.ReactNode }) {
  const s = useStore();
  const now = useNow();
  const c = chapters(s, now, UNLOCK_AT).find((x) => x.id === chapter)!;
  if (c.open && (s.accepted || s.role === "ananda")) return children;
  return (
    <Room world="cabinet">
      <div className="grid min-h-[70dvh] content-center gap-4">
        <Lock size={40} aria-hidden />
        <h1 className="text-5xl">This drawer is locked</h1>
        <p>{s.accepted ? `${c.note}.` : "Accept the invitation first."}</p>
        <Link className="btn justify-self-start" href={s.accepted ? "/hq" : "/"}>{s.accepted ? "Back to the cabinet" : "Read the invitation"}</Link>
      </div>
    </Room>
  );
}

"use client";
import { useId, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { savePhoto, useMedia } from "@/lib/photos";
import { sfx } from "@/lib/sound";

export function Photo({ id, alt, className = "", thumb }: { id?: string; alt: string; className?: string; thumb?: boolean }) {
  const url = useMedia(thumb ? "t" : "p", id);
  if (url === null) return <div className={`grid place-items-center bg-panel p-3 text-center text-sm text-panel-fg ${className}`}>This photo isn&apos;t on this phone</div>;
  // Local object URLs: next/image has nothing to optimise here.
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={alt} className={className} draggable={false} /> : <div className={`bg-panel ${className}`} aria-hidden />;
}

/** Opens the phone's own photo picker. Nothing is uploaded. */
export function PhotoPicker({ label, multiple, onPick, line, max = 12 }: {
  label: string;
  multiple?: boolean;
  onPick: (ids: string[]) => void;
  line?: boolean;
  max?: number;
}) {
  const id = useId();
  const [busy, setBusy] = useState(0);
  const [problem, setProblem] = useState("");

  async function add(list: FileList | null) {
    if (!list?.length) return;
    const files = Array.from(list).slice(0, max);
    setProblem(list.length > max ? `Only the first ${max} photos were added. You can add more after this.` : "");
    setBusy(files.length);
    const ids: string[] = [];
    let failed = 0;
    let full = false;
    // One at a time: decoding twelve camera photos together can crash a phone tab.
    for (const f of files) {
      try {
        ids.push(await savePhoto(f));
      } catch (e) {
        failed++;
        full ||= e instanceof DOMException && e.name === "QuotaExceededError";
      }
      setBusy((n) => n - 1);
    }
    setBusy(0);
    if (full) setProblem("This phone has no space left for more photos. Free some space, then try again.");
    else if (failed) setProblem(`${failed === 1 ? "One photo" : `${failed} photos`} couldn't be opened. Try a screenshot of it, or choose a JPG or PNG.`);
    if (ids.length) {
      sfx.shutter();
      onPick(ids);
    }
  }

  return (
    <div>
      <div className="relative inline-block">
        <input id={id} type="file" accept="image/*" multiple={multiple} disabled={busy > 0} className="peer absolute inset-0 h-full w-full opacity-0"
          onChange={(e) => { void add(e.target.files).finally(() => { e.target.value = ""; }); }} />
        <label htmlFor={id} className={`btn relative peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 ${line ? "btn-line" : ""}`}>
          <ImagePlus size={20} aria-hidden />
          {busy > 0 ? `Preparing ${busy} ${busy === 1 ? "photo" : "photos"}…` : label}
        </label>
      </div>
      <p role="status" className="text-[0.9375rem] empty:hidden mt-2">{problem}</p>
    </div>
  );
}

export function RemoveButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="icon-btn absolute top-1.5 right-1.5 z-10 bg-ink/85 text-white">
      <X size={19} aria-hidden />
    </button>
  );
}

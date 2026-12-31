"use client";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { ChevronLeft, Volume2, VolumeX, X } from "lucide-react";
import { useStore } from "@/lib/store";

export type World = "cabinet" | "casefile" | "darkroom" | "velvet" | "surabaya" | "midnight" | "morning";

export function SoundButton() {
  const sound = useStore((s) => s.sound);
  const patch = useStore((s) => s.patch);
  return (
    <button className="icon-btn" onClick={() => patch({ sound: !sound })} aria-label={sound ? "Turn sound off" : "Turn sound on"}>
      {sound ? <Volume2 size={21} aria-hidden /> : <VolumeX size={21} aria-hidden />}
    </button>
  );
}

export function Room({ world, back, wide, children }: {
  world: World;
  back?: { href: string; label: string };
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <main className="room" data-world={world}>
      <div className={wide ? "column-wide" : "column"}>
        <nav className="mb-3 flex min-h-11 items-center justify-between" aria-label="Main">
          {back ? (
            <Link href={back.href} className="btn btn-bare -ml-2 gap-1 !no-underline">
              <ChevronLeft size={20} aria-hidden /> {back.label}
            </Link>
          ) : <span />}
          <SoundButton />
        </nav>
        {children}
      </div>
    </main>
  );
}

export function Field({ label, note, area, value, onChange, ...rest }: {
  label: string;
  note?: string;
  area?: boolean;
  value: string;
  onChange: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) {
  const id = useId();
  const shared = { id, className: "field", value, "aria-describedby": note ? `${id}-n` : undefined };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {area ? (
        <textarea {...shared} rows={4} placeholder={rest.placeholder} maxLength={rest.maxLength ?? 4000} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...rest} {...shared} maxLength={rest.maxLength ?? 200} onChange={(e) => onChange(e.target.value)} />
      )}
      {note && <p id={`${id}-n`} className="mt-1.5 text-[0.9375rem] opacity-85">{note}</p>}
    </div>
  );
}

/** A native modal dialog, so focus, Escape and screen readers just work. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      d?.close();
    };
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="sticky top-0 z-10 -mx-5 mb-3 flex items-center justify-between bg-panel px-5 pt-2 pb-1">
        <h2 className="text-2xl">{title}</h2>
        <button className="icon-btn -mr-2" onClick={onClose} aria-label="Close"><X size={22} aria-hidden /></button>
      </div>
      {children}
    </dialog>
  );
}

export function Choices<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T | "";
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, text]) => (
          <button type="button" key={v} className="choice" aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>
        ))}
      </div>
    </fieldset>
  );
}

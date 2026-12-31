"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { saveVoice, useMedia } from "@/lib/photos";

export function VoicePlayer({ id }: { id: string }) {
  const url = useMedia("v", id);
  if (url === null) return <p>This recording isn&apos;t on this phone.</p>;
  return url ? <audio controls src={url} className="w-full" /> : null;
}

const MAX = 120;

export function VoiceRecorder({ onSaved }: { onSaved: (id: string) => void }) {
  const [seconds, setSeconds] = useState(-1);
  const [problem, setProblem] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  const live = useRef(true);
  const recording = seconds >= 0;

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  useEffect(() => {
    if (seconds >= MAX && rec.current?.state === "recording") rec.current.stop();
  }, [seconds]);

  if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices) return null;

  async function start() {
    setProblem("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!live.current) return stream.getTracks().forEach((t) => t.stop());
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (!live.current) return;
        setSeconds(-1);
        try {
          if (chunks.length) onSaved(await saveVoice(new Blob(chunks, { type: r.mimeType })));
        } catch {
          setProblem("The recording couldn't be saved. This phone may be out of space.");
        }
      };
      rec.current = r;
      r.start();
      setSeconds(0);
    } catch {
      setProblem("The microphone is blocked. Allow it for this site in your browser settings, or write your version instead.");
    }
  }

  return (
    <div>
      <button type="button" className="btn btn-line" onClick={() => (recording ? rec.current?.stop() : void start())}>
        {recording ? <><Square size={18} aria-hidden /> Stop at {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</> : <><Mic size={19} aria-hidden /> Record a voice note</>}
      </button>
      <p role="alert" className="mt-2 empty:hidden">{problem}</p>
    </div>
  );
}

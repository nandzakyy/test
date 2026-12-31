"use client";
import { useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { leaf } from "@/lib/time";
import { sfx } from "@/lib/sound";

export function Leaf({ date, children, className = "", numeral }: {
  date: [number, number, number];
  children?: React.ReactNode;
  className?: string;
  numeral?: React.ReactNode;
}) {
  const l = leaf(...date);
  return (
    <div className={`leaf ${l.red ? "red" : ""} ${className}`}>
      <div className="flex items-baseline justify-between font-display text-xl"><span>{l.month}</span><span>{l.year}</span></div>
      <div className="num py-3 text-center">{numeral ?? l.day}</div>
      <div className="flex items-baseline justify-between border-t-2 border-current/25 pt-2">
        <span className="wd font-display text-2xl">{l.weekday}</span><span>{l.pasaran}</span>
      </div>
      {children}
    </div>
  );
}

export function Pad({ children, under = true }: { children: React.ReactNode; under?: boolean }) {
  return (
    <div className="pad">
      <div className="binding" aria-hidden />
      <div className="stubs" aria-hidden />
      <div className="relative -mt-2">{children}</div>
      {under && <div className="under" aria-hidden />}
    </div>
  );
}

/** The page is held at the top by the binding: it hinges, then comes away. */
export function TearLeaf({ children, onTear }: { children: React.ReactNode; onTear: () => void }) {
  const y = useMotionValue(0);
  const x = useMotionValue(0);
  const rotate = useTransform([x, y], ([a, b]: number[]) => a / 14 + b / 40);
  const rotateX = useTransform(y, [0, 160], [0, -16]);
  const [torn, setTorn] = useState(false);
  const busy = useRef(false);
  const still = useReducedMotion();

  async function tear() {
    if (busy.current) return;
    busy.current = true;
    sfx.tear();
    navigator.vibrate?.([30, 20, 40, 20, 90]);
    setTorn(true);
    if (!still) {
      void animate(x, x.get() + 90, { duration: 0.9 });
      await animate(y, window.innerHeight, { duration: 0.9, ease: [0.5, 0, 0.9, 0.6] });
    }
    onTear();
  }

  return (
    <>
      <motion.div drag dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }} dragElastic={0.55} dragMomentum={false}
        style={{ x, y, rotate, rotateX, transformPerspective: 900, originY: 0, touchAction: "none" }}
        className={`relative z-10 cursor-grab active:cursor-grabbing ${torn ? "torn" : ""}`}
        onDragEnd={(_, i) => { if (Math.hypot(i.offset.x, i.offset.y) > 130 || i.velocity.y > 700) void tear(); }}>
        {children}
      </motion.div>
      {!torn && <button className="btn absolute -bottom-20 left-1/2 z-0 w-max -translate-x-1/2" onClick={() => void tear()}>Tear off the page</button>}
    </>
  );
}

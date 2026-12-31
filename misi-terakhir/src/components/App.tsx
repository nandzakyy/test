"use client";
import { MotionConfig } from "motion/react";
import { useHydrated } from "@/lib/time";

/** Progress lives on this device, so nothing renders until it has been read. */
export function App({ children }: { children: React.ReactNode }) {
  const ready = useHydrated();
  return (
    <MotionConfig reducedMotion="user">
      {ready ? children : (
        <div className="room grid place-items-center" data-world="cabinet" role="status">
          Opening the cabinet…
        </div>
      )}
      <noscript>This adventure needs JavaScript. Turn it on in your browser settings and reload.</noscript>
    </MotionConfig>
  );
}

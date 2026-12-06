"use client";

import { useEffect, useRef } from "react";
import { sceneState } from "@/lib/sceneState";

/**
 * "000 / 108": counts the mala's beads as they drop in, then reads "Tied · complete" and fades
 * away. Reads the scene's shared state each frame and writes the DOM directly (no re-renders).
 */
export default function MalaCounter() {
  const el = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const cap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    let shown = -1;
    let doneAt = 0;
    const tick = (now: number) => {
      const m = sceneState.mala;
      const box = el.current;
      if (box && num.current && cap.current) {
        if (m.count !== shown) {
          shown = m.count;
          num.current.textContent = String(m.count).padStart(3, "0");
        }
        if (m.done && !doneAt) {
          doneAt = now;
          cap.current.textContent = "Tied · complete";
        }
        // visible while dropping and for a moment after; gone for good after that
        const on = m.started && (!doneAt || now - doneAt < 2200);
        box.classList.toggle("is-on", on);
        if (doneAt && now - doneAt > 3200) return; // finished: stop the loop
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={el} className="mala-count" aria-hidden>
      <span className="mala-count__num">
        <span ref={num}>000</span>
        <span className="mala-count__of"> / 108</span>
      </span>
      <span ref={cap} className="mala-count__cap">
        Born of light
      </span>
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { MALA_BEADS, sceneState } from "@/lib/sceneState";

/**
 * "000 / 027" during the born-of-light sequence in the Two Woods section: "Returning to light",
 * then "Born of light" as the beads are threaded, then "Tied · complete", then it fades away.
 * Plays again whenever the sequence replays. Reads shared state each frame (no re-renders).
 */
export default function MalaCounter() {
  const el = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const cap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    let shown = -1;
    let label = "";
    let lastOn = -1e9;
    const tick = (now: number) => {
      const m = sceneState.mala;
      const st = sceneState.story;
      const box = el.current;
      if (box && num.current && cap.current) {
        const count = st.phase === "return" ? MALA_BEADS : m.count;
        if (count !== shown) {
          shown = count;
          num.current.textContent = String(count).padStart(3, "0");
        }
        const text = st.phase === "return" ? "Returning to light" : st.phase === "tie" ? "Tied · complete" : "Born of light";
        if (text !== label) {
          label = text;
          cap.current.textContent = text;
        }
        if (st.phase !== "idle") lastOn = now;
        // visible during the sequence and for a moment after it ends
        box.classList.toggle("is-on", now - lastOn < 1600);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={el} className="mala-count" aria-hidden>
      <span className="mala-count__num">
        <span ref={num}>{String(MALA_BEADS).padStart(3, "0")}</span>
        <span className="mala-count__of"> / {String(MALA_BEADS).padStart(3, "0")}</span>
      </span>
      <span ref={cap} className="mala-count__cap">
        Born of light
      </span>
    </div>
  );
}

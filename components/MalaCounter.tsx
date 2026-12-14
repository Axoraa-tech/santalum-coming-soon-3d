"use client";

import { useEffect, useRef } from "react";
import { MALA_BEADS, sceneState } from "@/lib/sceneState";

/**
 * "000 / 027" while the mala is born of light: it sits just under the mala and counts the beads
 * as they land ("Born of light"), then "Tied · complete", then fades away. Part of the mala's
 * layer: the text of the page scrolls away beneath both. Reads shared state each frame (no re-renders).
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
    let lx = -1;
    let ly = -1;
    const tick = (now: number) => {
      const m = sceneState.mala;
      const st = sceneState.story;
      const sc = sceneState.screen;
      const box = el.current;
      if (box && num.current && cap.current) {
        if (m.count !== shown) {
          shown = m.count;
          num.current.textContent = String(m.count).padStart(3, "0");
        }
        const text = st.phase === "tie" || st.phase === "done" ? "Tied · complete" : "Born of light";
        if (text !== label) {
          label = text;
          cap.current.textContent = text;
        }
        const live = st.phase === "draw" || st.phase === "tie";
        if (live) lastOn = now;
        // visible while the beads are threaded and for a moment after the knot, and only while the
        // mala is held above the page: it leaves as soon as the mala lets go, before the text comes back
        // over this spot
        box.classList.toggle("is-on", now - lastOn < 1400 && sc.on > 0.3 && st.hold > 0.92);
        // just under the mala, following it
        const x = Math.round(sc.x);
        const y = Math.round(sc.y + sc.r * 0.9 + 10);
        if (x !== lx || y !== ly) {
          box.style.setProperty("--x", `${x}px`);
          box.style.setProperty("--y", `${y}px`);
          lx = x;
          ly = y;
        }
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
        <span className="mala-count__of"> / {String(MALA_BEADS).padStart(3, "0")}</span>
      </span>
      <span ref={cap} className="mala-count__cap">
        Born of light
      </span>
    </div>
  );
}

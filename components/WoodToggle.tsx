"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { onWoodChange, setWood } from "@/lib/sceneState";
import { woodNames } from "@/lib/content";

/**
 * Sandalwood / Red Sanders switch. The page colour changes with a circular wipe from the
 * point you tap (see Experience). The sliding pill is sized to the active label, because the
 * two labels are different lengths.
 */
export default function WoodToggle({ className = "" }: { className?: string }) {
  const [wood, setW] = useState<"red" | "white">("white");
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => onWoodChange((m) => setW(m > 0.5 ? "white" : "red")), []);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const place = () => {
      const on = el.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
      if (!on) return;
      el.style.setProperty("--thumb-x", `${on.offsetLeft}px`);
      el.style.setProperty("--thumb-w", `${on.offsetWidth}px`);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    void document.fonts?.ready.then(place);
    return () => ro.disconnect();
  }, [wood]);

  const pick = (mix: number) => (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const origin = e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    setWood(mix, { origin, source: "user" });
  };

  return (
    <div className={`switch ${className}`} role="group" aria-label="Choose a wood" ref={track}>
      <span className="switch__thumb" aria-hidden />
      <button type="button" data-wood="white" aria-pressed={wood === "white"} onClick={pick(1)}>
        {woodNames.white.short}
      </button>
      <button type="button" data-wood="red" aria-pressed={wood === "red"} onClick={pick(0)}>
        {woodNames.red.short}
      </button>
    </div>
  );
}

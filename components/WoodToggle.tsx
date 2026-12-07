"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { onPreview, onWoodChange, setWood, type WoodPreview } from "@/lib/sceneState";
import { woodNames } from "@/lib/content";

/**
 * Sandalwood / Red Sanders switch. The page colour changes with a circular wipe from the
 * point you tap (see Experience). The sliding pill is sized to the active label, because the
 * two labels are different lengths.
 *
 * Before the one-time automatic preview (Experience), the wood that is coming fills in over the
 * seconds until it switches, and the same on the way back: the switch is its own timer.
 */
export default function WoodToggle({ className = "" }: { className?: string }) {
  const [wood, setW] = useState<"red" | "white">("white");
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => onWoodChange((m) => setW(m > 0.5 ? "white" : "red")), []);

  const [due, setDue] = useState<WoodPreview>(null);
  useEffect(() => onPreview(setDue), []);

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
      {(["white", "red"] as const).map((k) => (
        <button key={k} type="button" data-wood={k} aria-pressed={wood === k} onClick={pick(k === "white" ? 1 : 0)}>
          {due?.to === k && (
            <span className="switch__fill" key={due.at} style={{ animationDuration: `${due.ms}ms` }} aria-hidden />
          )}
          {woodNames[k].short}
        </button>
      ))}
    </div>
  );
}

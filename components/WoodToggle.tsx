"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { onPreview, onWoodChange, setWood, type WoodPreview } from "@/lib/sceneState";
import { woodNames } from "@/lib/content";

/**
 * Sandalwood / Red Sanders switch. The page colour changes with a circular wipe from the
 * point you tap (see Experience). The sliding pill is sized to the active label, because the
 * two labels are different lengths.
 *
 * Before the one-time automatic preview (Experience), the wood that is coming fills in and a small
 * timer under the switch counts down to it, and then back.
 */
export default function WoodToggle({ className = "" }: { className?: string }) {
  const [wood, setW] = useState<"red" | "white">("white");
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => onWoodChange((m) => setW(m > 0.5 ? "white" : "red")), []);

  const [due, setDue] = useState<WoodPreview>(null);
  const [left, setLeft] = useState(0);
  useEffect(() => onPreview(setDue), []);
  useEffect(() => {
    if (!due) return;
    const tick = () => setLeft(Math.max(1, Math.ceil((due.at - performance.now()) / 1000)));
    tick();
    const id = window.setInterval(tick, 100);
    return () => clearInterval(id);
  }, [due]);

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
      <span className={`switch__due${due ? " is-on" : ""}`} aria-hidden>
        {due && (
          <>
            <svg viewBox="0 0 20 20" key={due.at}>
              <circle cx="10" cy="10" r="8" />
              <circle className="switch__ring" cx="10" cy="10" r="8" style={{ animationDuration: `${due.ms}ms` }} />
            </svg>
            <span>
              {due.back ? "Back to " : ""}
              {woodNames[due.to].short} in <b>{left}</b>
            </span>
          </>
        )}
      </span>
    </div>
  );
}

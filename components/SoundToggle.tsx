"use client";

import { useEffect, useState } from "react";
import { onSound, onVisibility, setSound, strike } from "@/lib/bowl";
import { onWoodChange } from "@/lib/sceneState";

const MUTED_KEY = "santalum:muted";

/**
 * The singing bowl's switch in the header. Browsers forbid sound before the visitor touches,
 * clicks or presses a key, so the bowl starts on that first gesture, unless they muted it on
 * an earlier visit. The button mutes and unmutes, and the choice is remembered.
 */
export default function SoundToggle() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const off = onSound(setOn);
    // choosing a wood rings the bowl: sandalwood a little higher, red sanders deeper
    const offWood = onWoodChange((mix, o) => {
      if (o.source === "user") strike(0.55, mix > 0.5 ? 1 : 0.84, 1.2);
    });
    document.addEventListener("visibilitychange", onVisibility);
    const cleanup = () => {
      off();
      offWood();
      document.removeEventListener("visibilitychange", onVisibility);
    };

    let muted = false;
    try {
      muted = localStorage.getItem(MUTED_KEY) === "1";
    } catch {
      /* storage blocked: treat as not muted */
    }
    if (muted) return cleanup;

    // These events count as a user gesture for audio (a touch's pointerdown does not on iOS).
    const EVENTS = ["pointerup", "touchend", "keydown", "click"] as const;
    const first = (e: Event) => {
      if ((e.target as HTMLElement | null)?.closest?.("[data-sound-toggle]")) return;
      setSound(true);
      remove();
    };
    const remove = () => EVENTS.forEach((n) => window.removeEventListener(n, first, true));
    EVENTS.forEach((n) => window.addEventListener(n, first, { capture: true, passive: true }));
    return () => {
      cleanup();
      remove();
    };
  }, []);

  return (
    <button
      type="button"
      className={`sound${on ? " sound--on" : ""}`}
      data-sound-toggle
      aria-pressed={on}
      aria-label={on ? "Mute the singing bowl" : "Play the singing bowl"}
      onClick={() => {
        const next = !on;
        setSound(next);
        try {
          localStorage.setItem(MUTED_KEY, next ? "0" : "1");
        } catch {
          /* storage blocked: the choice lasts for this visit */
        }
      }}
    >
      <span className="sound__bars" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} style={{ animationDelay: `${i * 0.18}s` }} />
        ))}
      </span>
      <span className="sound__label">{on ? "Sound on" : "Sound off"}</span>
    </button>
  );
}

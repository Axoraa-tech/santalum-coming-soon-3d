"use client";

import { useEffect, useRef, useState } from "react";
import { onSound, onVisibility, setSound, soundOn, strike } from "@/lib/bowl";
import { onWoodChange } from "@/lib/sceneState";

const MUTED_KEY = "santalum:muted";

const isMuted = () => {
  try {
    return localStorage.getItem(MUTED_KEY) === "1";
  } catch {
    return false; // storage blocked: treat as not muted
  }
};

/**
 * The singing bowl's switch in the header. Browsers forbid sound before the visitor taps,
 * clicks or presses a key, so the bowl starts on the first such gesture that the browser
 * accepts, unless they muted it on an earlier visit. A swipe to scroll is not a gesture for
 * audio, so the page keeps listening until a real tap unlocks it. Using the switch at all
 * ends the automatic start; the choice is remembered.
 */
export default function SoundToggle() {
  const [on, setOn] = useState(false);
  const disarm = useRef<() => void>(() => {});

  useEffect(() => {
    const off = onSound(setOn);
    // choosing a wood rings the bowl: sandalwood a little higher, red sanders deeper
    const offWood = onWoodChange((mix, o) => {
      if (o.source === "user") strike(0.55, mix > 0.5 ? 1 : 0.84, 1.2);
    });
    document.addEventListener("visibilitychange", onVisibility);

    let armed = !isMuted();
    let moved = false;
    const onTouchStart = () => {
      moved = false;
    };
    const onTouchMove = () => {
      moved = true;
    };
    const first = (e: Event) => {
      if (!armed) return;
      if ((e.target as HTMLElement | null)?.closest?.("[data-sound-toggle]")) return; // the switch handles itself
      if (e.type === "touchend" && moved) return; // the end of a scroll swipe
      if (e instanceof KeyboardEvent && (e.key === "Escape" || e.repeat)) return; // not a gesture for audio
      if (isMuted()) return void disarm.current();
      void setSound(true).then((ok) => {
        if (ok) disarm.current(); // otherwise keep listening for the next tap
      });
    };
    const EVENTS = ["touchend", "click", "keydown"] as const;
    const opts = { capture: true, passive: true };
    disarm.current = () => {
      armed = false;
      EVENTS.forEach((n) => window.removeEventListener(n, first, opts));
      window.removeEventListener("touchstart", onTouchStart, opts);
      window.removeEventListener("touchmove", onTouchMove, opts);
    };
    if (armed) {
      EVENTS.forEach((n) => window.addEventListener(n, first, opts));
      window.addEventListener("touchstart", onTouchStart, opts);
      window.addEventListener("touchmove", onTouchMove, opts);
    }

    return () => {
      off();
      offWood();
      document.removeEventListener("visibilitychange", onVisibility);
      disarm.current();
    };
  }, []);

  return (
    <button
      type="button"
      className={`sound${on ? " sound--on" : ""}`}
      data-sound-toggle
      aria-pressed={on}
      onClick={() => {
        disarm.current();
        const next = !soundOn();
        void setSound(next);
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
      <span className="sound__text">
        Sound<span aria-hidden>{on ? " on" : " off"}</span>
      </span>
    </button>
  );
}

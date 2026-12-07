"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { onWoodChange, sceneState, setWood } from "@/lib/sceneState";
import { woods } from "@/lib/content";

/**
 * A tall section with a sticky panel. Scrolling through it moves the bracelet, and the whole
 * page, from classic sandalwood to red sanders; leaving it restores the wood you had chosen.
 */
export default function WoodCompare() {
  const wrap = useRef<HTMLElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState<"red" | "white">("white");

  useEffect(() => onWoodChange((m) => setActive(m > 0.5 ? "white" : "red")), []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    let before = 1;
    const st = ScrollTrigger.create({
      trigger: wrap.current,
      start: "top top",
      end: "bottom bottom",
      onEnter: () => {
        before = sceneState.targetMix;
      },
      onEnterBack: () => {
        before = sceneState.targetMix;
      },
      onUpdate: (self) => {
        if (!self.isActive) return;
        // starts on classic, moves to red as you scroll
        const m = gsap.utils.clamp(0, 1, (self.progress - 0.22) / 0.3);
        setWood(1 - m, { source: "scroll" });
        if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
      },
      onLeave: () => setWood(before, { source: "scroll" }),
      onLeaveBack: () => setWood(before, { source: "scroll" }),
    });
    return () => st.kill();
  }, []);

  return (
    <section
      id="material"
      className="compare"
      ref={wrap}
      data-pose="0,-0.1,0.54,0.5,0.195,0.48"
      data-fit-compact=".compare__intro|.wood"
      data-product="bracelet"
      data-shot="material"
      data-enter="0.04"
      aria-labelledby="compare-h"
    >
      <div className="compare__sticky">
        <header className="compare__head">
          <h2 id="compare-h" className="h2" data-split>
            {woods.heading}
          </h2>
          <p className="compare__intro">{woods.intro}</p>
        </header>

        <div className="compare__cols">
          {woods.items.map((w) => (
            <article key={w.key} className={`wood wood--${w.key} ${active === w.key ? "is-active" : ""}`}>
              <p className="wood__label">
                <img className="wood__swatch" src={`/material/swatch-${w.key}.webp`} alt="" width={160} height={160} />
                {w.label}
              </p>
              <p className="wood__botanical">
                <em>{w.botanical}</em> · {w.family}
              </p>
              <p className="wood__line">{w.line}</p>
              <dl className="wood__facts">
                {w.facts.map((f) => (
                  <div key={f.k}>
                    <dt>{f.k}</dt>
                    <dd>{f.v}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>

        <div className="compare__progress" aria-hidden>
          <span>{woods.items[0].label}</span>
          <span className="compare__rail">
            <span ref={bar} />
          </span>
          <span>{woods.items[1].label}</span>
        </div>
      </div>
    </section>
  );
}

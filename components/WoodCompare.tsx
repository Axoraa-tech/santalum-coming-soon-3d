"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { onWoodChange, setWood } from "@/lib/sceneState";
import { woods } from "@/lib/content";
import Split from "./Split";

/**
 * A tall section with a sticky panel. Scrolling through it moves the 3D heartwood
 * from classic sandalwood to red sanders heartwood; the copy follows.
 */
export default function WoodCompare() {
  const wrap = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState<"red" | "white">("white");

  useEffect(() => onWoodChange((m) => setActive(m > 0.5 ? "white" : "red")), []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      trigger: wrap.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        // starts on Classic, moves to Red as you scroll
        const m = gsap.utils.clamp(0, 1, (self.progress - 0.35) / 0.3);
        setWood(1 - m);
        if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
      },
      onLeave: () => setWood(1),
      onLeaveBack: () => setWood(1),
    });
    return () => st.kill();
  }, []);

  return (
    <section id="material" className="compare" ref={wrap} data-pose="0,-0.15,0.62,0.5,0.13" data-product="bracelet" aria-labelledby="compare-h">
      <div className="compare__sticky">
        <header className="compare__head">
          <p className="eyebrow">The material</p>
          <h2 id="compare-h" className="display" data-split>
            <Split text={woods.heading} />
          </h2>
          <p className="compare__intro">{woods.intro}</p>
        </header>

        <div className="compare__cols">
          {woods.items.map((w) => (
            <article key={w.key} className={`wood wood--${w.key} ${active === w.key ? "is-active" : ""}`}>
              <p className="wood__label">
                <i className={`swatch swatch--${w.key}`} aria-hidden /> {w.label}
              </p>
              <p className="wood__botanical">{w.botanical}</p>
              <p className="wood__family">{w.family}</p>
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
          <span className="compare__end">Classic</span>
          <span className="compare__rail">
            <span ref={bar} />
          </span>
          <span className="compare__end">Red Sanders</span>
        </div>
      </div>
    </section>
  );
}

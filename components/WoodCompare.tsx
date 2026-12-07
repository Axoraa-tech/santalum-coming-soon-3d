"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { onWoodChange, sceneState, setWood } from "@/lib/sceneState";
import { woods } from "@/lib/content";

const COMPACT = "(max-width: 760px), (max-width: 1100px) and (orientation: portrait)";

/** On phones the panel sticks just below the mala, where the text is whole again (--veil-end, measured by Experience). */
function stuckAt() {
  if (!window.matchMedia(COMPACT).matches) return 0;
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--veil-end"));
  return Number.isFinite(v) ? v : window.innerHeight * 0.435 + 70;
}

/** The screen's height with the browser's bars showing (100svh). */
function smallHeight() {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
  document.body.appendChild(probe);
  const h = probe.offsetHeight;
  probe.remove();
  return h;
}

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
    // Once the panel has come to the foot of the section and scrolls away with it, it is set there
    // as an ordinary block (the same place on screen): a sticky panel scrolling away makes Chrome
    // hide the 3D stage across the strip at the top of the screen it has scrolled up through.
    const panel = wrap.current?.querySelector<HTMLElement>(".compare__sticky");
    const settle = (atFoot: boolean) => {
      if (!panel || !wrap.current) return;
      panel.style.position = atFoot ? "relative" : "";
      panel.style.top = atFoot ? `${wrap.current.offsetHeight - panel.offsetHeight}px` : "";
    };
    const foot = ScrollTrigger.create({
      trigger: wrap.current,
      start: () => `bottom-=${(panel?.offsetHeight ?? 0) + stuckAt()} top`,
      end: "bottom top",
      onToggle: (self) => settle(self.isActive),
      onRefresh: (self) => settle(self.isActive),
    });
    const moved = () => foot.refresh();
    window.addEventListener("veilend", moved);
    return () => {
      window.removeEventListener("veilend", moved);
      st.kill();
      foot.kill();
      settle(false);
    };
  }, []);

  // The card has only so much room: on phones, between the mala and the foot of the screen; elsewhere,
  // its row of the panel. Facts that don't fit give way, the last first.
  useEffect(() => {
    const cols = wrap.current?.querySelector<HTMLElement>(".compare__cols");
    const panel = cols?.parentElement;
    if (!cols || !panel) return;
    const fit = () => {
      const cards = [...cols.querySelectorAll<HTMLElement>(".wood")];
      const facts = cards.map((c) => [...c.querySelectorAll<HTMLElement>(".wood__facts > div")]);
      facts.flat().forEach((f) => (f.style.display = ""));
      const room = window.matchMedia(COMPACT).matches
        ? smallHeight() - stuckAt() - (panel.offsetHeight - cols.offsetHeight)
        : cols.clientHeight;
      cards.forEach((card, k) => {
        for (let i = facts[k].length - 1; i >= 0 && card.offsetHeight > room; i--) facts[k][i].style.display = "none";
      });
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener("resize", fit);
    window.addEventListener("veilend", fit);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("veilend", fit);
    };
  }, []);

  return (
    <section
      id="material"
      className="compare"
      ref={wrap}
      data-pose="0,-0.1,0.54,0.5,0.195,0.48"
      data-pose-compact="#intro"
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

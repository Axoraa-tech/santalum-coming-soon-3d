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
 * A tall section with a sticky panel. Arriving in it, the bracelet and the whole page show
 * classic sandalwood for three seconds, then move to red sanders; leaving it restores the wood
 * you had chosen.
 */
export default function WoodCompare() {
  const wrap = useRef<HTMLElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState<"red" | "white">("white");

  useEffect(() => onWoodChange((m) => setActive(m > 0.5 ? "white" : "red")), []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    // Arriving in the section, the page shows classic sandalwood, then moves to red sanders by
    // itself: after three seconds, or as soon as the visitor has scrolled a little way into the
    // section, whichever comes first (the section is only about a screen of scrolling, so the
    // change is never missed and the scroll is never spent waiting). The bar shows how close it
    // is.
    const HOLD = 3000;
    const SCROLL_AT = 0.35;
    let t0 = 0;
    let waiting = false;
    let progress = 0;
    const setBar = (v: number) => {
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, Math.max(0, v)).toFixed(3)})`;
    };
    const turn = () => {
      waiting = false;
      gsap.ticker.remove(tick);
      setBar(1);
      setWood(0, { source: "scroll" });
    };
    function tick() {
      if (!waiting) return;
      const byTime = sceneState.reducedMotion ? 0 : (performance.now() - t0) / HOLD;
      const p = Math.max(byTime, progress / SCROLL_AT);
      setBar(p);
      if (p >= 1) turn();
    }
    const stop = () => {
      waiting = false;
      gsap.ticker.remove(tick);
    };
    const arrive = (self: ScrollTrigger) => {
      stop();
      sceneState.compare.inside = true;
      progress = self.progress;
      // coming back up from below, the visitor has seen the change already: the page keeps the
      // wood it is in, and going on up still restores the one from before the section
      if (self.direction < 0) {
        setBar(sceneState.targetMix > 0.5 ? 0 : 1);
        return;
      }
      sceneState.compare.before = sceneState.targetMix;
      setWood(1, { source: "scroll" });
      setBar(0);
      t0 = performance.now();
      waiting = true;
      gsap.ticker.add(tick);
    };
    // Leaving downwards, the page stays in the wood it has come to: the next section is already
    // on screen by then, and changing its colours under the reader looked broken. Going back up
    // above the section restores the wood you had before (unless you picked one here by hand).
    const leave = (self: ScrollTrigger) => {
      const done = waiting;
      stop();
      sceneState.compare.inside = false;
      if (self.direction > 0) {
        // scrolled straight through before the change: finish it, so the page below is red
        if (done) turn();
        return;
      }
      setBar(0);
      if (Math.abs(sceneState.targetMix - sceneState.compare.before) > 0.01) setWood(sceneState.compare.before, { source: "scroll" });
    };
    // a wood picked by hand while here wins, now and after leaving
    const offPick = onWoodChange((m, o) => {
      if (o.source !== "user" || !sceneState.compare.inside) return;
      stop();
      sceneState.compare.before = m;
      setBar(m > 0.5 ? 0 : 1);
    });
    const st = ScrollTrigger.create({
      trigger: wrap.current,
      start: "top top",
      end: "bottom 35%",
      onEnter: arrive,
      onEnterBack: arrive,
      onLeave: leave,
      onLeaveBack: leave,
      onUpdate: (self) => {
        progress = self.progress;
      },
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
      stop();
      offPick();
      sceneState.compare.inside = false;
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

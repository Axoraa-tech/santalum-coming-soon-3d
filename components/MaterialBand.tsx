"use client";

import { setWood } from "@/lib/sceneState";
import { material } from "@/lib/content";
import Split from "./Split";

/**
 * The raw material: both woods side by side as full-height grain, with the cut wood and the
 * powder; red sanders also as furniture (a museum piece, credited). The panel of the wood on show is
 * the wider one; tapping a panel switches the page to it.
 */
export default function MaterialBand() {
  return (
    <section
      id="material-band"
      className="matter"
      data-pose="0,0,0.6,0.3"
      data-product="none"
      data-shot="matter"
      aria-labelledby="matter-h"
    >
      <header className="matter__head">
        <h2 id="matter-h" className="h1" data-split>
          <Split text={material.heading} />
        </h2>
        <p className="lede">{material.intro}</p>
      </header>

      <div className="matter__panels">
        {material.woods.map((w) => (
          <article key={w.key} className={`slab slab--${w.key}`} aria-labelledby={`slab-${w.key}`}>
            <img className="slab__grain" src={`/material/grain-${w.key}.webp`} alt="" loading="lazy" decoding="async" />
            {w.feature && (
              <figure className="slab__plate">
                <img
                  src={w.feature.src}
                  srcSet={`${w.feature.src} 640w, ${w.feature.src2x} 1200w`}
                  sizes="(max-width: 900px) 60vw, 320px"
                  alt={w.feature.alt}
                  width={640}
                  height={427}
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>
                  <b>{w.feature.title}</b>
                  <span>{w.feature.note}</span>
                  <small>{w.feature.credit}</small>
                </figcaption>
              </figure>
            )}
            <div className="slab__text">
              <h3 id={`slab-${w.key}`} className="slab__name">
                {w.label}
              </h3>
              <p className="slab__botanical">{w.botanical}</p>
              <p className="slab__body">{w.body}</p>
              <div className="slab__thumbs">
                {w.thumbs.map((t) => (
                  <img key={t.src} src={t.src} alt={t.alt} width={640} height={640} loading="lazy" decoding="async" />
                ))}
              </div>
            </div>
            <button
              type="button"
              className="slab__pick"
              aria-label={`Show the page in ${w.label.toLowerCase()}`}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const origin = e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : { x: r.left + r.width / 2, y: r.top + r.height / 2 };
                setWood(w.key === "white" ? 1 : 0, { origin, source: "user" });
              }}
            />
          </article>
        ))}
      </div>
    </section>
  );
}

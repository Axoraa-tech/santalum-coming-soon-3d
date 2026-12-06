"use client";

import { useEffect, useRef } from "react";
import { hero } from "@/lib/content";

// Anchor points of the two labels, in % of the photo frame (2048 × 1144).
// The white anchor sits on a front bead of the bracelet (moved onto the sticks by scripts/move-bracelet.py).
const ANCHORS = { white: { x: 44.14, y: 40.38 }, red: { x: 85.16, y: 57.69 } } as const;

/**
 * The product photo: a red sanders bowl of sandalwood powder, sticks with a sandalwood bracelet
 * resting on them, and oil, cut out of its background. Each wood has its own baked look (Sandalwood lights the
 * contents, Red Sanders lights the bowl); a label is drawn to each.
 */
export default function HeroPhoto() {
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const draw = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!w) return;
      const px = (v: number) => (v / w) * 100;
      const py = (v: number) => (v / h) * 100;
      (["white", "red"] as const).forEach((k) => {
        const tag = el.querySelector<HTMLElement>(`.tag--${k}`);
        const path = el.querySelector<SVGPathElement>(`.callout--${k}`);
        if (!tag || !path) return;
        const { x: ax, y: ay } = ANCHORS[k];
        const tl = tag.offsetLeft;
        const tt = tag.offsetTop;
        const tw = tag.offsetWidth;
        const th = tag.offsetHeight;
        let sx: number, sy: number, ex: number, ey: number;
        if (tt > h * 0.9) {
          // labels under the bowl (phones): the line rises from the label's outer edge
          sx = px(k === "red" ? tl + tw - 20 : tl + 24);
          sy = py(tt - 6);
          ex = sx;
          ey = sy + (ay - sy) * 0.45;
        } else if (tl + tw / 2 < w / 2) {
          sx = px(tl + tw + 10);
          sy = py(tt + th * 0.36);
          ex = sx + (ax - sx) * 0.35;
          ey = sy;
        } else {
          sx = px(tl - 10);
          sy = py(tt + th * 0.36);
          ex = sx + (ax - sx) * 0.35;
          ey = sy;
        }
        path.setAttribute("d", `M${sx.toFixed(2)} ${sy.toFixed(2)} L${ex.toFixed(2)} ${ey.toFixed(2)} L${ax} ${ay}`);
      });
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    void document.fonts?.ready.then(draw);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="piece" ref={frame}>
      {/* the two looks are baked (scripts/bake-hero.py); switching wood just crossfades them */}
      <img className="piece__layer piece__layer--white" src="/hero/fg-white.webp" alt="" decoding="async" fetchPriority="high" />
      <img className="piece__layer piece__layer--red" src="/hero/fg-red.webp" alt="" decoding="async" />
      <div className="piece__notes">
        <svg className="callouts" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <path className="callout callout--white" d="" />
          <path className="callout callout--red" d="" />
        </svg>
        <span className="dot dot--white" style={{ left: `${ANCHORS.white.x}%`, top: `${ANCHORS.white.y}%` }} aria-hidden />
        <span className="dot dot--red" style={{ left: `${ANCHORS.red.x}%`, top: `${ANCHORS.red.y}%` }} aria-hidden />
        <p className="tag tag--white">
          <em>{hero.labels.white.botanical}</em>
          <span>{hero.labels.white.detail}</span>
        </p>
        <p className="tag tag--red">
          <em>{hero.labels.red.botanical}</em>
          <span>{hero.labels.red.detail}</span>
        </p>
      </div>
    </div>
  );
}

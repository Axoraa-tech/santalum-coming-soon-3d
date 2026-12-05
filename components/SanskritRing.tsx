"use client";

import { useEffect, useRef } from "react";
import { sceneState } from "@/lib/sceneState";

/**
 * Classical Sanskrit lines about sandalwood, set on one continuous path. Around the bracelet
 * it is a halo; as you scroll on it unrolls, from the bottom outwards, into a border that runs
 * round the edge of the screen, and it closes back into a halo for the last section.
 * The halo and the border are the same line of text on one path, so nothing jumps.
 */
const VERSES = [
  "चन्दनं शीतलं लोके चन्दनादपि चन्द्रमाः", // Sandalwood is cool in the world; the moon is cooler still
  "गन्धसारः", // Gandhasāra, "essence of fragrance", a classical name for sandalwood
  "चन्द्रचन्दनयोर्मध्ये शीतला साधुसङ्गतिः", // Cooler than moon and sandalwood is the company of the good
  "श्वेतचन्दनम्", // white (classic) sandalwood
  "घृष्टं घृष्टं पुनरपि पुनश्चन्दनं चारुगन्धम्", // Rubbed again and again, sandalwood stays fragrant
  "मलयजम्", // Malayaja: born of the Malaya hills
  "रक्तचन्दनम्", // red sandalwood (red sanders)
];
const COPY = VERSES.join("  ॥  ") + "  ॥  ";
const TEXT = COPY.repeat(8);
const N = 240;

/** A point on a rounded rectangle's outline, starting at the bottom centre and going clockwise. */
function rectPoint(u: number, x0: number, y0: number, x1: number, y1: number, r: number): [number, number] {
  const w = x1 - x0;
  const h = y1 - y0;
  const straightW = w - 2 * r;
  const straightH = h - 2 * r;
  const arc = (Math.PI / 2) * r;
  const segs = [straightW / 2, arc, straightH, arc, straightW, arc, straightH, arc, straightW / 2];
  const total = segs.reduce((a, b) => a + b, 0);
  let d = u * total;
  const cx = (x0 + x1) / 2;
  for (let i = 0; i < segs.length; i++) {
    const L = segs[i];
    if (d <= L || i === segs.length - 1) {
      const f = L ? Math.min(1, d / L) : 0;
      switch (i) {
        case 0: return [cx - f * (straightW / 2), y1];
        case 1: { const a = Math.PI / 2 + f * (Math.PI / 2); return [x0 + r + Math.cos(a) * r, y1 - r + Math.sin(a) * r]; }
        case 2: return [x0, y1 - r - f * straightH];
        case 3: { const a = Math.PI + f * (Math.PI / 2); return [x0 + r + Math.cos(a) * r, y0 + r + Math.sin(a) * r]; }
        case 4: return [x0 + r + f * straightW, y0];
        case 5: { const a = -Math.PI / 2 + f * (Math.PI / 2); return [x1 - r + Math.cos(a) * r, y0 + r + Math.sin(a) * r]; }
        case 6: return [x1, y0 + r + f * straightH];
        case 7: { const a = f * (Math.PI / 2); return [x1 - r + Math.cos(a) * r, y1 - r + Math.sin(a) * r]; }
        default: return [x1 - r - f * (straightW / 2), y1];
      }
    }
    d -= L;
  }
  return [cx, y1];
}

export default function SanskritRing() {
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  const tp = useRef<SVGTextPathElement>(null);
  const text = useRef<SVGTextElement>(null);
  const gap = useRef<SVGEllipseElement>(null);
  const measure = useRef<SVGTextElement>(null);

  useEffect(() => {
    let raf = 0;
    let copyAt16 = 0; // length of one copy of the verses at 16px
    let offset = 0;
    let last = performance.now();
    let lastD = "";
    const measureCopy = () => {
      if (measure.current) copyAt16 = measure.current.getComputedTextLength();
    };
    measureCopy();
    void document.fonts?.ready.then(measureCopy);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = sceneState;
      const el = svg.current;
      if (!el || !path.current || !tp.current || !text.current) return;
      const show = s.ring.show;
      el.style.opacity = String(Math.min(1, show));
      if (show < 0.01) return;

      const W = window.innerWidth;
      const H = window.innerHeight;
      const compact = W < 760;
      const m = Math.min(1, Math.max(0, s.ring.frame));
      // halo: a circle a little wider than the bracelet
      const cx = s.screen.x;
      const cy = s.screen.y;
      const R = Math.max(40, s.screen.r * 1.2 + (compact ? 6 : 12));
      // border: a rounded rectangle just inside the screen edge
      const inset = compact ? 7 : 12;
      const corner = compact ? 14 : 22;

      let d = "";
      for (let i = 0; i <= N; i++) {
        const u = (i % N) / N;
        const a = Math.PI / 2 + u * Math.PI * 2;
        const hx = cx + Math.cos(a) * R;
        const hy = cy + Math.sin(a) * R;
        const [fx, fy] = rectPoint(u, inset, inset, W - inset, H - inset, corner);
        // unroll from the bottom outwards: points nearer the bottom move first
        const fromBottom = Math.min(u, 1 - u) * 2; // 0 at the bottom, 1 at the top
        const k = Math.min(1, Math.max(0, m * 1.7 - fromBottom * 0.7));
        const e = k * k * (3 - 2 * k);
        const x = hx + (fx - hx) * e;
        const y = hy + (fy - hy) * e;
        d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      }
      if (d !== lastD) {
        path.current.setAttribute("d", d);
        lastD = d;
      }
      const size = (compact ? 13 : 16) + ((compact ? 9.5 : 12.5) - (compact ? 13 : 16)) * m;
      text.current.style.fontSize = `${size}px`;
      const copyLen = copyAt16 * (size / 16);
      if (!s.reducedMotion) offset += dt * (compact ? 14 : 20);
      if (copyLen > 0) offset %= copyLen;
      tp.current.setAttribute("startOffset", String(-(copyLen - offset)));
      // a soft gap where the line starts and ends (bottom centre), so the join never shows
      if (gap.current) {
        const ex = cx + (W / 2 - cx) * m;
        const ey = cy + R + (H - inset - (cy + R)) * m;
        gap.current.setAttribute("cx", ex.toFixed(1));
        gap.current.setAttribute("cy", ey.toFixed(1));
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <svg className="sanskrit" ref={svg} aria-hidden>
      <defs>
        <radialGradient id="sk-gap">
          <stop offset="0.35" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </radialGradient>
        <mask id="sk-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
          <rect width="100%" height="100%" fill="#fff" />
          <ellipse ref={gap} rx="54" ry="26" fill="url(#sk-gap)" />
        </mask>
        <path id="sk-path" ref={path} d="M0 0" />
      </defs>
      <text ref={measure} className="sanskrit__measure" style={{ fontSize: 16 }}>
        {COPY}
      </text>
      <g mask="url(#sk-mask)">
        <text ref={text} className="sanskrit__text" dominantBaseline="middle">
          <textPath ref={tp} href="#sk-path">
            {TEXT}
          </textPath>
        </text>
      </g>
    </svg>
  );
}

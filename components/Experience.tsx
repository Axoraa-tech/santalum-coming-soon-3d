"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { onWoodChange, sceneState, setWood, type Anchor, type Product } from "@/lib/sceneState";
import LogoLockup from "./LogoLockup";

const Scene = dynamic(() => import("./three/Scene"), { ssr: false });

function readPose(el: Element) {
  // x, y, scale, tilt, then optionally: y on phones (fraction of height), scale on phones
  const [x, y, scale, tilt, my, ms] = (el.getAttribute("data-pose") ?? "0,0,1,0.3").split(",").map(Number);
  return { x, y, scale, tilt, my: Number.isFinite(my) ? my : undefined, ms: Number.isFinite(ms) ? ms : undefined };
}

/**
 * On phones a section can keep the piece exactly where another section had it, and the camera's
 * angle on it (data-pose-compact: a selector for that section), so it stays put across both.
 */
function sameAs(el: HTMLElement) {
  const sel = el.dataset.poseCompact;
  return sel ? document.querySelector<HTMLElement>(sel) : null;
}

/**
 * Scroll stops for the 3D piece: it rests in a section's pose while that section fills the
 * screen, and travels to the next pose in between.
 */
function measureAnchors() {
  const vh = window.innerHeight;
  const compact = window.matchMedia("(max-width: 760px), (max-width: 1100px) and (orientation: portrait)").matches;
  const list: Anchor[] = [...document.querySelectorAll<HTMLElement>("[data-pose]")].map((el) => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    const h = el.offsetHeight;
    // how early the piece arrives, in screens before the section's top (data-enter, data-enter-compact)
    const enter = Number((compact && el.dataset.enterCompact) || el.dataset.enter || 0.3);
    let from = top - vh * enter;
    let to = top + h - vh * 0.72;
    if (to < from) from = to = (from + to) / 2;
    return {
      from,
      to,
      pose: readPose((compact && sameAs(el)) || el),
      product: (el.getAttribute("data-product") as Product) ?? "bracelet",
      id: el.getAttribute("data-shot") || el.id || "hero",
      shot: (compact && sameAs(el)?.dataset.shot) || undefined,
    };
  });
  list.sort((a, b) => a.from - b.from);
  for (let i = 1; i < list.length; i++) {
    // a short gap still gets a travel of at least a third of a screen
    const gap = list[i].from - list[i - 1].to;
    if (gap < vh * 0.33) {
      const need = (vh * 0.33 - gap) / 2;
      list[i - 1].to -= need;
      list[i].from += need;
      if (list[i - 1].to < list[i - 1].from) list[i - 1].to = list[i - 1].from;
      if (list[i].from > list[i].to) list[i].to = list[i].from;
    }
  }
  sceneState.anchors = list;
}

const THEME_COLOR = { white: "#EADFCB", red: "#EFDAD3" };

type VT = { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void };
let running: VT | null = null;
/** The wood most recently asked for. A wipe sets the page's wood a moment after it is asked for,
 * so a second change in that moment must compare with this, not with the page, and the wipe then
 * lands on whichever wood was asked for last. */
let wanted: "white" | "red" | undefined;

/**
 * Change the page's wood. A tap (or the one-time preview) wipes the finished colours in as a circle
 * from that point; anything else (scrolling through "Two woods") lets the palette ease across.
 */
function applyWood(next: "white" | "red", origin?: { x: number; y: number }) {
  const root = document.documentElement;
  if ((wanted ?? root.dataset.wood) === next) return;
  wanted = next;
  const meta = () => document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[wanted ?? next]);
  const doc = document as Document & { startViewTransition?: (cb: () => void) => VT };
  // The wipe freezes a picture of the old page outside the growing circle for a second: while
  // the page is moving that reads as the screen getting stuck, so then the palette eases instead.
  const moving = Math.abs(sceneState.velocity) > 0.3;
  if (!origin || moving || !doc.startViewTransition || sceneState.reducedMotion) {
    root.dataset.wood = next;
    meta();
    return;
  }
  running?.skipTransition();
  const { x, y } = origin;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = doc.startViewTransition(() => {
    // no fades inside the new view, so the circle reveals the final colours
    root.classList.add("wood-swap");
    const now = wanted ?? next;
    root.dataset.wood = now;
    // the 3D wood changes with the page, so the circle reveals a finished red (or classic) mala
    sceneState.mix = sceneState.targetMix = now === "white" ? 1 : 0;
    meta();
  });
  running = vt;
  vt.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 1100, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => {});
  vt.finished.finally(() => {
    if (running === vt) running = null;
    requestAnimationFrame(() => root.classList.remove("wood-swap"));
  });
}

/**
 * Client shell: fixed WebGL layer, intro loader, smooth scrolling and all
 * scroll-driven choreography. Content is rendered by the server page as children.
 */
export default function Experience({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [minTime, setMinTime] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const loaded = ready && minTime;

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sceneState.reducedMotion = reduced;
    const t = setTimeout(() => setMinTime(true), reduced ? 600 : 4200);
    // never trap the visitor behind the loader
    const failSafe = setTimeout(() => setReady(true), 7000);
    try {
      const c = document.createElement("canvas");
      if (!(c.getContext("webgl2") || c.getContext("webgl"))) setWebgl(false);
    } catch {
      setWebgl(false);
    }
    return () => {
      clearTimeout(t);
      clearTimeout(failSafe);
    };
  }, []);

  useEffect(() => {
    if (!webgl) setReady(true);
  }, [webgl]);

  // the page colour follows the wood; only taps and the preview get the circular wipe
  useEffect(
    () =>
      onWoodChange((mix, opts) => {
        const next = mix > 0.5 ? "white" : "red";
        applyWood(next, opts.source === "scroll" ? undefined : opts.origin);
      }),
    [],
  );

  useEffect(() => {
    document.documentElement.classList.toggle("is-loaded", loaded);
    if (!loaded) return;

    gsap.registerPlugin(ScrollTrigger);
    const reduced = sceneState.reducedMotion;
    const lenis = reduced ? null : new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1 });
    let raf = 0;
    const onNativeScroll = () => {
      sceneState.scroll = window.scrollY;
    };
    if (lenis) {
      lenis.on("scroll", (e: { velocity: number; progress: number; scroll: number }) => {
        sceneState.velocity = e.velocity;
        sceneState.progress = e.progress;
        sceneState.scroll = e.scroll;
        ScrollTrigger.update();
      });
      const tick = (time: number) => {
        lenis.raf(time);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    } else {
      window.addEventListener("scroll", onNativeScroll, { passive: true });
    }
    sceneState.scroll = window.scrollY;
    const decay = gsap.ticker.add(() => {
      sceneState.velocity *= 0.92;
    });

    // in-page anchor links go through Lenis
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a[href^='#']") as HTMLAnchorElement | null;
      if (!a) return;
      const target = document.querySelector(a.getAttribute("href")!);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target as HTMLElement, { offset: 0, duration: 1.6 });
      else target.scrollIntoView();
    };
    document.addEventListener("click", onClick);

    // a one-time preview: five seconds after the page has loaded, show the other wood for three
    // seconds, then return. Scrolling away first or picking a wood calls it off.
    const WAIT = 5000;
    const SHOW = 3000;
    let userPicked = false;
    const timers: number[] = [];
    const cancelPreview = () => {
      timers.forEach(clearTimeout);
      timers.length = 0;
      window.removeEventListener("scroll", onPreviewScroll);
    };
    const offPick = onWoodChange((_, o) => {
      if (o.source === "user" && !userPicked) {
        userPicked = true;
        cancelPreview();
      }
    });
    let previewShown = false;
    function onPreviewScroll() {
      if (!previewShown && window.scrollY > innerHeight * 0.4) cancelPreview();
    }
    if (!reduced && window.scrollY <= innerHeight * 0.4) {
      const start = sceneState.targetMix > 0.5 ? 1 : 0;
      const woodOf = (mix: number) => (mix > 0.5 ? "white" : "red") as "white" | "red";
      const btn = (w: string) => document.querySelector<HTMLElement>(`.site-header .switch button[data-wood="${w}"]`);
      const atTop = () => window.scrollY <= innerHeight * 0.4;
      const centre = (el: HTMLElement | null) => {
        const r = el?.getBoundingClientRect();
        return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined;
      };
      window.addEventListener("scroll", onPreviewScroll, { passive: true });
      timers.push(
        window.setTimeout(() => {
          previewShown = true;
          window.removeEventListener("scroll", onPreviewScroll);
          setWood(1 - start, { origin: atTop() ? centre(btn(woodOf(1 - start))) : undefined, source: "auto" });
          timers.push(
            window.setTimeout(() => {
              // already in Two Woods, which runs the wood itself: just restore this wood on leaving
              if (sceneState.compare.inside) {
                sceneState.compare.before = start;
                return;
              }
              // back to this wood: a circle only if the visitor is still at the top, otherwise ease
              setWood(start, { origin: atTop() ? centre(btn(woodOf(start))) : undefined, source: "auto" });
            }, SHOW),
          );
        }, WAIT),
      );
    }

    // the 3D piece fades to a light ghost while it sits behind text, and comes back when it is
    // clear of it
    const stage = document.querySelector<HTMLElement>(".stage");
    const TEXT =
      ".hero__line, .hero__foot, .col > *, .compare__head > *, .wood.is-active, .heritage__inner > *, .circle__card, .footer";
    let blocks: HTMLElement[] = [];
    const collect = () => {
      blocks = [...document.querySelectorAll<HTMLElement>(TEXT)];
    };
    collect();
    let hide = 0;
    let lastOpacity = "";
    let lastLift = 0;
    let softRaf = 0;
    const footerEl = document.querySelector<HTMLElement>(".footer");

    // While the mala is being threaded it is held in place and sits above the page: the text that
    // scrolls up to it fades out and passes beneath it (a mask on each section it crosses). On
    // phones that is a band across the screen ending just under the mala and its counter; on wider
    // screens, a soft circle round the mala.
    // On phones the mala keeps that lead after the threading too, until Two Woods has gone by: it
    // stays in the same place at the top, sharp and in front, and what scrolls up to it fades out
    // beneath it (Two Woods shows only its card there, below the band).
    const sections = [...document.querySelectorAll<HTMLElement>("main > section")];
    const materialEl = document.querySelector<HTMLElement>("#material");
    const leadSections = materialEl ? sections.slice(0, sections.indexOf(materialEl) + 1) : sections;
    const counterEl = document.querySelector<HTMLElement>(".mala-count");
    const veiled = new Map<HTMLElement, string>();
    const VEIL_FADE = 90;
    /** on phones: the band ends a little below the tassel's tip, then fades back in over this */
    const BAND_EDGE = 1.3;
    const BAND_FADE = 70;
    const unveil = (el: HTMLElement) => {
      el.style.removeProperty("mask-image");
      el.style.removeProperty("-webkit-mask-image");
    };
    /**
     * Hide the text under the mala. amount: how fully (0..1). Phones: a band across the screen,
     * from the mala's top down to a little below its tassel (or the bead counter, `pad` px lower),
     * and `above` (0..1) of the way up to the top of the screen too, once the mala has risen to its
     * place there. Elsewhere: a soft circle round it.
     */
    const veil = (amount: number, above: number, pad: number, held: number, x: number, y: number, r: number) => {
      if (amount < 0.01 || r < 4) {
        if (veiled.size) {
          veiled.forEach((_, el) => unveil(el));
          veiled.clear();
        }
        return;
      }
      const compact = innerWidth < 760 || (innerWidth <= 1100 && innerHeight > innerWidth);
      const keep = `rgba(0,0,0,${(1 - amount).toFixed(3)})`;
      const keepAbove = `rgba(0,0,0,${(1 - amount * above).toFixed(3)})`;
      const fadeUp = 16;
      const top = y - r;
      const edge = y + r * BAND_EDGE + pad;
      // while threading, everything that scrolls up under it; after that, on phones, only up to
      // the end of Two Woods
      const list = held > 0.01 || !compact ? sections : leadSections;
      // only the sections the band (or circle) crosses on screen carry a mask
      const lo = Math.max(0, compact ? (above > 0.005 ? 0 : top - fadeUp) : y - r * 1.04 - VEIL_FADE);
      const hi = Math.min(innerHeight, compact ? edge + BAND_FADE : y + r * 1.04 + VEIL_FADE);
      // measure every section first, then write the masks
      const rects = sections.map((sec) => sec.getBoundingClientRect());
      sections.forEach((sec, k) => {
        const b = rects[k];
        if (b.bottom < lo || b.top > hi || lo >= hi || !list.includes(sec)) {
          if (veiled.delete(sec)) unveil(sec);
          return;
        }
        const at = (v: number) => `${Math.round(v - b.top)}px`;
        const m = compact
          ? `linear-gradient(to bottom, ${keepAbove} ${at(top - fadeUp)}, ${keep} ${at(top)}, ${keep} ${at(edge)}, #000 ${at(edge + BAND_FADE)})`
          : `radial-gradient(circle at ${Math.round(x - b.left)}px ${Math.round(y - b.top)}px, ${keep} ${Math.round(r * 1.04)}px, #000 ${Math.round(r * 1.04 + VEIL_FADE)}px)`;
        if (veiled.get(sec) === m) return;
        sec.style.setProperty("mask-image", m);
        sec.style.setProperty("-webkit-mask-image", m);
        veiled.set(sec, m);
      });
    };
    let lastT = performance.now();
    let lead = 0;
    let pad = 0;
    let bandEnd = 0;
    const soften = (now: number) => {
      softRaf = requestAnimationFrame(soften);
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      // The piece belongs to the last section: once the footer comes up, the whole stage
      // scrolls away with that section instead of staying fixed over the footer.
      const footTop = footerEl ? footerEl.getBoundingClientRect().top : Infinity;
      const lift = Math.round(Math.min(0, footTop - innerHeight));
      const { x, r, on } = sceneState.screen;
      const y = sceneState.screen.y + lift;
      const held = sceneState.story.hold;
      const compactNow = innerWidth < 760 || (innerWidth <= 1100 && innerHeight > innerWidth);
      // on phones the mala leads until Two Woods has scrolled up past it
      const leading = compactNow && !!materialEl && on > 0.05 && r > 4 && materialEl.getBoundingClientRect().bottom > y - r;
      lead += ((leading ? 1 : 0) - lead) * (1 - Math.exp(-dt * 8));
      // (as it shrinks away before the next section, what is under it comes back, once it is mostly gone)
      const present = Math.min(1, Math.max(0, (on - 0.1) / 0.5));
      // how far it has risen from the hero to its place at the top (where it stays on phones)
      const stops = sceneState.anchors;
      const at = stops.findIndex((a) => a.id === "intro");
      let rise = 1;
      if (at > 0) {
        const t = Math.min(1, Math.max(0, (sceneState.scroll - stops[at - 1].to) / Math.max(1, stops[at].from - stops[at - 1].to)));
        rise = t * t * (3 - 2 * t);
      }
      // the bead counter hangs below the tassel while it shows: the band reaches below it too
      const below = counterEl?.classList.contains("is-on") && r > 4 ? Math.max(0, counterEl.getBoundingClientRect().bottom + 6 - (y + r * BAND_EDGE)) : 0;
      pad += (below - pad) * (1 - Math.exp(-dt * 6));
      // where the text is whole again below the mala, once it has settled in its place on a phone:
      // Two Woods lays its card out below this (--veil-end)
      if (compactNow && rise > 0.999 && lead > 0.9 && held < 0.02 && on > 0.95 && r > 4) {
        const end = Math.round(y + r * BAND_EDGE + BAND_FADE);
        // only while the page is still, and by a few px: a flick changes the mala's size a little,
        // and every change moves the stuck Two Woods card and re-fits it
        if (Math.abs(end - bandEnd) >= 4 && Math.abs(sceneState.velocity) < 0.2) {
          bandEnd = end;
          document.documentElement.style.setProperty("--veil-end", `${end}px`);
          window.dispatchEvent(new Event("veilend"));
        }
      }
      let target = 0;
      // held above the page, or leading on a phone, the mala stays sharp; otherwise it softens
      // behind text
      if (on > 0.05 && r > 4 && held < 0.5 && lead < 0.5) {
        for (const el of blocks) {
          const b = el.getBoundingClientRect();
          if (b.bottom < 0 || b.top > innerHeight || !b.width || !b.height) continue;
          // the wood cards: hidden ones don't count, and on phones a card is a solid panel that
          // sits in front of the piece, so there is nothing to soften behind it
          if (el.classList.contains("wood") && (compactNow || getComputedStyle(el).opacity === "0")) continue;
          // how far the piece reaches into the block (negative: still that far away)
          const dx = Math.max(b.left - x, 0, x - b.right);
          const dy = Math.max(b.top - y, 0, y - b.bottom);
          const reach = r - Math.hypot(dx, dy);
          // a light touch (the tassel tip) stays sharp; a real overlap goes all the way to a ghost
          const t = Math.min(1, Math.max(0, (reach - r * 0.06) / (r * 0.2)));
          target = Math.max(target, t * t * (3 - 2 * t));
          if (target >= 1) break;
        }
      }
      // all the measuring above is done before anything is written: a style write followed by a
      // read in the same frame forces the browser to recalculate mid-frame (the scroll stutter)
      if (stage && lift !== lastLift) {
        stage.style.transform = lift ? `translate3d(0, ${lift}px, 0)` : "";
        lastLift = lift;
      }
      veil(on > 0.05 ? Math.max(held, lead * present) : 0, Math.max(held, rise), pad, held, x, y, r);
      hide += (target - hide) * (1 - Math.exp(-dt * 7));
      if (Math.abs(target - hide) < 0.004) hide = target;
      if (!stage) return;
      // a fade only: a CSS blur on the full-screen canvas (redrawn every frame, under the blurred
      // header glass) is what made scrolling drop frames on phones
      const opacity = (1 - hide * 0.84).toFixed(2);
      if (opacity !== lastOpacity) {
        stage.style.opacity = opacity;
        lastOpacity = opacity;
      }
    };
    softRaf = requestAnimationFrame(soften);

    const ctx = gsap.context(() => {
      // hero entrance: the line, then the word letter by letter, then the bowl rises
      const tl = gsap.timeline({ delay: 0.1 });
      tl.from(".site-header", { opacity: 0, y: -14, duration: 1.1, ease: "expo.out" }, 0)
        .from(".hero__line", { opacity: 0, y: 18, filter: "blur(6px)", duration: 1.1, ease: "expo.out" }, 0.1)
        .from(".hero__word .ch", { yPercent: 40, opacity: 0, filter: "blur(12px)", duration: 1.3, stagger: 0.06, ease: "expo.out" }, 0.2)
        .from(".hero .piece", { y: reduced ? 0 : innerHeight * 0.5, duration: 1.7, ease: "expo.out" }, 0.35)
        .from(".hero__photo", { opacity: 0, duration: 1.4, ease: "power2.out" }, 1.0)
        .from(".hero .piece__notes", { opacity: 0, duration: 0.9, ease: "power2.out" }, 1.5);
      // the "Opening soon" box pops in whole with the labels (a CSS animation on html.is-loaded)

      // hero scroll: the bowl and photo lift and grow a little, the word sinks and fades
      if (!reduced) {
        gsap
          .timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.5 } })
          .to(".hero .piece, .hero__photo", { yPercent: -14, scale: 1.06, ease: "none" }, 0)
          .to(".hero__word", { yPercent: 30, opacity: 0.2, ease: "none" }, 0);
        // the line, labels and footer are gone before the bracelet rises through
        gsap
          .timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "40% top", scrub: 0.4 } })
          .to(".hero__line, .hero__foot, .hero .piece__notes", { opacity: 0, y: -24, ease: "none" }, 0);
      }

      // word-by-word headline reveals
      document.querySelectorAll<HTMLElement>("[data-split]").forEach((el) => {
        const words = el.querySelectorAll(".w > span");
        if (!words.length) return;
        gsap.from(words, {
          yPercent: reduced ? 0 : 105,
          duration: 1.2,
          stagger: 0.05,
          ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 86%" },
        });
      });

      // hairlines draw in
      document.querySelectorAll<HTMLElement>("[data-line]").forEach((el) => {
        gsap.from(el, {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 1.5,
          ease: "expo.inOut",
          scrollTrigger: { trigger: el, start: "top 90%" },
        });
      });

      // the making: steps light up in sequence as you scroll
      const steps = gsap.utils.toArray<HTMLElement>("[data-step]");
      if (steps.length) {
        gsap.from(steps, {
          opacity: 0.2,
          stagger: 0.25,
          ease: "none",
          scrollTrigger: { trigger: "[data-steps]", start: "top 85%", end: "bottom 55%", scrub: true },
        });
      }
    });

    ScrollTrigger.config({ ignoreMobileResize: true });
    ScrollTrigger.addEventListener("refresh", measureAnchors);
    ScrollTrigger.addEventListener("refresh", collect);
    ScrollTrigger.refresh();
    measureAnchors();
    const onOrient = () => setTimeout(() => ScrollTrigger.refresh(), 350);
    window.addEventListener("orientationchange", onOrient);
    // fonts and images change section heights: measure again once they are in
    void document.fonts?.ready.then(() => ScrollTrigger.refresh());
    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", onLoad, { once: true });

    return () => {
      ctx.revert();
      offPick();
      cancelPreview();
      gsap.ticker.remove(decay);
      document.removeEventListener("click", onClick);
      window.removeEventListener("orientationchange", onOrient);
      window.removeEventListener("scroll", onNativeScroll);
      window.removeEventListener("load", onLoad);
      ScrollTrigger.removeEventListener("refresh", measureAnchors);
      ScrollTrigger.removeEventListener("refresh", collect);
      cancelAnimationFrame(softRaf);
      veiled.forEach((_, el) => unveil(el));
      cancelAnimationFrame(raf);
      lenis?.destroy();
      ScrollTrigger.getAll().forEach((s) => s.kill());
    };
  }, [loaded]);

  return (
    <>
      <div className={`loader ${loaded ? "loader--done" : ""}`} aria-hidden={loaded}>
        <LogoLockup id="loader" />
      </div>

      <div className="stage" aria-hidden>
        {webgl ? <Scene onReady={() => setReady(true)} /> : null}
      </div>

      {children}
    </>
  );
}

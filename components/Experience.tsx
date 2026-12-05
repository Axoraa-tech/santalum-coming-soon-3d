"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { onWoodChange, sceneState, type Product } from "@/lib/sceneState";
import LogoLockup from "./LogoLockup";

const Scene = dynamic(() => import("./three/Scene"), { ssr: false });

function readPose(el: Element) {
  const [x, y, scale, tilt, my] = (el.getAttribute("data-pose") ?? "0,0,1,0.3").split(",").map(Number);
  return { x, y, scale, tilt, my: Number.isFinite(my) ? my : undefined };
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
    const t = setTimeout(() => setMinTime(true), reduced ? 600 : 4300);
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

  // soft gold light that follows the pointer (fine pointers only)
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const light = document.querySelector<HTMLElement>(".spotlight");
    if (!light) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        light.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // keep UI accents in step with the material on screen
  useEffect(
    () =>
      onWoodChange((mix) => {
        document.documentElement.dataset.wood = mix > 0.5 ? "white" : "red";
      }),
    [],
  );

  useEffect(() => {
    document.documentElement.classList.toggle("is-loaded", loaded);
    if (!loaded) return;

    gsap.registerPlugin(ScrollTrigger);
    const reduced = sceneState.reducedMotion;
    const lenis = reduced ? null : new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1 });
    let raf = 0;
    if (lenis) {
      lenis.on("scroll", (e: { velocity: number; progress: number }) => {
        sceneState.velocity = e.velocity;
        sceneState.progress = e.progress;
        ScrollTrigger.update();
      });
      const tick = (time: number) => {
        lenis.raf(time);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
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
      if (lenis) lenis.scrollTo(target as HTMLElement, { offset: 0 });
      else target.scrollIntoView();
    };
    document.addEventListener("click", onClick);

    const ctx = gsap.context(() => {
      // hero entrance
      gsap.from("[data-hero] > *", {
        y: reduced ? 0 : 40,
        opacity: 0,
        duration: 1.4,
        stagger: 0.12,
        ease: "expo.out",
        delay: 0.15,
      });
      gsap.from(".site-header", { opacity: 0, y: -16, duration: 1.2, delay: 0.5, ease: "expo.out" });

      // object poses per section
      document.querySelectorAll("[data-pose]").forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 55%",
          end: "bottom 45%",
          onToggle: (self) => {
            if (self.isActive) {
              sceneState.pose = readPose(el);
              sceneState.product = (el.getAttribute("data-product") as Product) ?? sceneState.product;
              // the camera's shot for this section: data-shot, else the section's id or class
              const shot = el.getAttribute("data-shot") || el.id || [...el.classList].find((c) => c !== "section") || "hero";
              if (shot !== sceneState.shot) {
                sceneState.shot = shot;
                sceneState.shotAt = performance.now() / 1000;
              }
            }
          },
        });
      });

      // word-by-word headline reveals
      document.querySelectorAll<HTMLElement>("[data-split]").forEach((el) => {
        gsap.from(el.querySelectorAll(".w > span"), {
          yPercent: reduced ? 0 : 110,
          opacity: reduced ? 0 : 1,
          duration: 1.3,
          stagger: 0.06,
          ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 85%" },
        });
      });

      // general fade-up reveals
      document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          y: reduced ? 0 : 36,
          opacity: 0,
          duration: 1.3,
          ease: "expo.out",
          delay: Number(el.dataset.delay ?? 0),
          scrollTrigger: { trigger: el, start: "top 88%" },
        });
      });

      // hairlines draw in
      document.querySelectorAll<HTMLElement>("[data-line]").forEach((el) => {
        gsap.from(el, {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 1.6,
          ease: "expo.inOut",
          scrollTrigger: { trigger: el, start: "top 90%" },
        });
      });

      // the making: steps light up in sequence as you scroll
      const steps = gsap.utils.toArray<HTMLElement>("[data-step]");
      if (steps.length) {
        gsap.from(steps, {
          opacity: 0.15,
          y: reduced ? 0 : 20,
          stagger: 0.25,
          ease: "none",
          scrollTrigger: { trigger: "[data-steps]", start: "top 80%", end: "bottom 50%", scrub: true },
        });
      }

      // parallax on large numerals / kickers
      document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
        gsap.to(el, {
          yPercent: Number(el.dataset.parallax),
          ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
    });

    ScrollTrigger.config({ ignoreMobileResize: true });
    ScrollTrigger.refresh();
    const onOrient = () => setTimeout(() => ScrollTrigger.refresh(), 350);
    window.addEventListener("orientationchange", onOrient);
    return () => {
      ctx.revert();
      gsap.ticker.remove(decay);
      document.removeEventListener("click", onClick);
      window.removeEventListener("orientationchange", onOrient);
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

      <div className="spotlight" aria-hidden />
      <div className="stage" aria-hidden>
        {webgl ? <Scene onReady={() => setReady(true)} /> : <div className="stage__fallback" />}
        <div className="stage__vignette" />
      </div>

      {children}
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import LogoLockup from "./LogoLockup";

/** Plays the logo animation the first time the lockup scrolls into view. */
export default function HeritageLockup() {
  const ref = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setPlay(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref}>
      <LogoLockup playing={play} id="heritage" className="lockup--large" />
    </div>
  );
}

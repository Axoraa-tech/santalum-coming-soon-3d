"use client";

import { useEffect, useState } from "react";
import { onWoodChange, setWood } from "@/lib/sceneState";

export default function WoodToggle() {
  const [wood, setW] = useState<"red" | "white">("white");
  useEffect(() => onWoodChange((m) => setW(m > 0.5 ? "white" : "red")), []);

  return (
    <div className="toggle" role="group" aria-label="Choose a sandalwood">
      <span className="toggle__label">View the wood</span>
      <div className="toggle__track">
        <span className={`toggle__thumb toggle__thumb--${wood}`} aria-hidden />
        <button type="button" aria-pressed={wood === "white"} onClick={() => setWood(1)}>
          <i className="swatch swatch--white" aria-hidden /> Classic
        </button>
        <button type="button" aria-pressed={wood === "red"} onClick={() => setWood(0)}>
          <i className="swatch swatch--red" aria-hidden /> Red Sanders
        </button>
      </div>
    </div>
  );
}

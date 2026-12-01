"use client";

import { useEffect, useState } from "react";

function parts(target: number) {
  const ms = Math.max(0, target - Date.now());
  return {
    Days: Math.floor(ms / 864e5),
    Hours: Math.floor((ms / 36e5) % 24),
    Minutes: Math.floor((ms / 6e4) % 60),
    Seconds: Math.floor((ms / 1e3) % 60),
  };
}

export default function Countdown({ date }: { date: string }) {
  const target = new Date(date).getTime();
  const [p, setP] = useState<ReturnType<typeof parts> | null>(null);

  useEffect(() => {
    setP(parts(target));
    const id = setInterval(() => setP(parts(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  if (Number.isNaN(target)) return null;
  return (
    <div className="countdown" aria-label="Time until Santalum Aroma opens">
      {Object.entries(p ?? { Days: 0, Hours: 0, Minutes: 0, Seconds: 0 }).map(([k, v]) => (
        <div key={k} className="countdown__cell">
          <span className="countdown__num">{String(v).padStart(2, "0")}</span>
          <span className="countdown__unit">{k}</span>
        </div>
      ))}
    </div>
  );
}

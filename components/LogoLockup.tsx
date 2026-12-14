import { EMBLEM_PATH, EMBLEM_VIEWBOX } from "@/lib/emblem";
import { brand } from "@/lib/content";
import { withYear } from "./WoodYear";

/**
 * Full Santalum Aroma lockup: tree emblem, wordmark, tagline and "Estd. 1985" (2018 in red sanders).
 * Animation is pure CSS and starts when the `is-playing` class is present, so the
 * same component serves the intro loader and the heritage section (triggered on scroll).
 */
export default function LogoLockup({ playing = true, className = "", id }: { playing?: boolean; className?: string; id?: string }) {
  const gid = `gold-${id ?? "lockup"}`;
  const letters = brand.wordmark.split("");
  return (
    <div className={`lockup ${playing ? "is-playing" : ""} ${className}`} role="img" aria-label={`${brand.name}, ${brand.tagline}, ${brand.established}`}>
      <svg className="lockup__emblem" viewBox={EMBLEM_VIEWBOX} aria-hidden>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9A6A36" />
            <stop offset="0.45" stopColor="#7D5427" />
            <stop offset="1" stopColor="#5F3D1C" />
          </linearGradient>
          <linearGradient id={`${gid}-shine`} x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#FFF6DD" stopOpacity="0.4" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`${gid}-clip`}>
            <path d={EMBLEM_PATH} fillRule="evenodd" />
          </clipPath>
        </defs>
        {/* 1. outline draws itself */}
        <path className="lockup__stroke" d={EMBLEM_PATH} pathLength={1} fill="none" stroke={`url(#${gid})`} strokeWidth="2" />
        {/* 2. gold fills in */}
        <path className="lockup__fill" d={EMBLEM_PATH} fillRule="evenodd" fill={`url(#${gid})`} />
        {/* 3. a light sweep crosses the emblem */}
        <g clipPath={`url(#${gid}-clip)`}>
          <rect className="lockup__shine" x="-400" y="-50" width="260" height="760" fill={`url(#${gid}-shine)`} />
        </g>
      </svg>

      <p className="lockup__word" aria-hidden>
        {letters.map((ch, i) => (
          <span key={i} style={{ "--i": i } as React.CSSProperties}>
            {ch === " " ? " " : ch}
          </span>
        ))}
        <sup className="lockup__reg">®</sup>
      </p>

      <p className="lockup__tag" aria-hidden>
        <span className="lockup__rule" />
        <span className="lockup__tagtext">{brand.tagline}</span>
        <span className="lockup__rule" />
      </p>

      <p className="lockup__estd" aria-hidden>
        <span className="lockup__rule lockup__rule--short" />
        <span>{withYear(brand.established)}</span>
        <span className="lockup__rule lockup__rule--short" />
      </p>
    </div>
  );
}

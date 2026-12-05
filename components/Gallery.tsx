import { collections } from "@/lib/content";
import Split from "./Split";

/**
 * The first pieces, in the client's own photographs. Portrait frames are arch-topped, after the
 * client's carved pendants and the temple arch; the pictures carry no captions.
 */
export default function Gallery() {
  return (
    <section
      id="collections"
      className="gallery"
      data-pose="0,0,0.6,0.3"
      data-product="none"
      data-shot="collections"
      aria-labelledby="collections-h"
    >
      <header className="gallery__head">
        <h2 id="collections-h" className="h1" data-split>
          <Split text={collections.heading} />
        </h2>
        <div className="gallery__aside">
          <p className="lede">{collections.intro}</p>
          <ul className="gallery__cats" aria-label="Collections">
            {collections.categories.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      </header>

      <div className="gallery__grid">
        {collections.pieces.map((p) => (
          <figure key={p.key} className={`frame frame--${p.key}`}>
            <img
              src={`/pieces/${p.key}.webp`}
              srcSet={`/pieces/${p.key}-sm.webp 640w, /pieces/${p.key}.webp 1200w`}
              sizes="(max-width: 760px) 92vw, 42vw"
              width={p.w}
              height={p.h}
              alt={p.alt}
              loading="lazy"
              decoding="async"
            />
          </figure>
        ))}
      </div>
    </section>
  );
}

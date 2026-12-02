import Emblem from "./Emblem";

/** Slow, endless band of the brand vocabulary, separated by the tree emblem. */
export default function Marquee({ words, reverse = false }: { words: string[]; reverse?: boolean }) {
  const row = (hidden: boolean) => (
    <div className="marquee__row" aria-hidden={hidden || undefined}>
      {words.map((w) => (
        <span key={w} className="marquee__item">
          <span className="marquee__word">{w}</span>
          <Emblem className="marquee__mark" title="" />
        </span>
      ))}
    </div>
  );
  return (
    <div className={`marquee ${reverse ? "marquee--reverse" : ""}`} role="presentation">
      <div className="marquee__track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

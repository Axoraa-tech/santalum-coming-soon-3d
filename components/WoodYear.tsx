import { Fragment } from "react";
import { brand } from "@/lib/content";

/**
 * The year Santalum Aroma was established, as the page's wood has it: 1985 for classic
 * sandalwood, 2018 for red sanders. Both are in the page; CSS shows (and
 * exposes to screen readers) only the one for the current wood.
 */
export default function WoodYear() {
  return (
    <span className="wood-year">
      <span className="wood-year__white">{brand.founded.white}</span>
      <span className="wood-year__red">{brand.founded.red}</span>
    </span>
  );
}

/** Copy with the sandalwood year in it, with that year following the page's wood. */
export function withYear(text: string) {
  const parts = text.split(brand.founded.white);
  return parts.map((p, i) => (
    <Fragment key={i}>
      {i > 0 ? <WoodYear /> : null}
      {p}
    </Fragment>
  ));
}

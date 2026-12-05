// Client product photos shown in the 3D frames, one "slot" per section.
// `classic` is shown by default (Classic Sandalwood leads); `red` is shown when the visitor
// switches to Red Sanders Wood (or while the Two Woods section moves to Red).
// All images are cropped to 4:5 and live in /public/products.

/** A cut-out (transparent background) with a depth map: rendered as a floating 3D relief, no frame. */
export type Cutout = { src: string; depth: string; aspect: number };
export type Slot = { classic: string; red?: string; alt: string; cutout?: Cutout };

// Cut-outs supplied by the client. aspect = width / height of the cut-out image.
const carvedBeads: Cutout = {
  src: "/products/cutouts/classic-carved-beads.webp",
  depth: "/products/cutouts/classic-carved-beads-depth.png",
  aspect: 1009 / 1400,
};

const p = (name: string) => `/products/${name}.jpg`;

export const slots: Record<string, Slot> = {
  hero: { classic: p("classic-ridged-bracelet"), red: p("red-sanders-bracelet"), alt: "Hand-finished sandalwood bead bracelet" },
  intro: { classic: p("classic-wheat-carving"), red: p("red-sanders-billet"), alt: "Carved sandalwood wheat sculpture" },
  compare: { classic: p("classic-mala"), red: p("red-sanders-mala"), alt: "Classic sandalwood mala and red sanders wood mala" },
  faiths: { classic: p("faith-buddha"), alt: "Carved sandalwood seated Buddha on a lotus" },
  manifesto: { classic: p("classic-birds-carving"), alt: "Sandalwood carving of two birds on a fruiting branch" },
  principles: { classic: p("classic-orchid-carving"), alt: "Sandalwood orchid carving with a butterfly" },
  collections: { classic: p("classic-hairpin"), red: p("red-sanders-bracelet"), alt: "Sandalwood plum-blossom hairpin" },
  philosophy: { classic: p("classic-carved-beads"), alt: "Hand-carved sandalwood prayer bracelet", cutout: carvedBeads },
  making: { classic: p("classic-wheat-carving"), red: p("red-sanders-billet"), alt: "Sandalwood carving" },
  packaging: { classic: p("classic-mala"), alt: "Classic sandalwood mala" },
  provenance: { classic: p("classic-carved-beads"), alt: "Hand-carved sandalwood prayer bracelet", cutout: carvedBeads },
  founder: { classic: p("classic-orchid-carving"), alt: "Sandalwood orchid carving" },
  circle: { classic: p("classic-ridged-bracelet"), red: p("red-sanders-bracelet"), alt: "Sandalwood bead bracelet" },
};

/** Extra photos shown as cards inside the "Sacred across faiths" section. */
export const faithPhotos = [
  { src: p("faith-dharma-pendant"), caption: "Carved pendant with the Dharma wheel and lotus" },
  { src: p("classic-mala"), caption: "Classic sandalwood prayer beads" },
  { src: p("red-sanders-mala"), caption: "Red sanders wood prayer beads" },
];

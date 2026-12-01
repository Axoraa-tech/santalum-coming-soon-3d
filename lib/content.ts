// All visible copy lives here so the client can edit wording without touching layout code.
// Source: "SANTULAM WEBSITE CONTENT", "Website Content – 1st Draft", brand vocabulary and
// brand building documents supplied by the client.

export const brand = {
  name: "Santalum Aroma",
  wordmark: "SANTALUM AROMA",
  tagline: "Essence of Luxury Wood",
  established: "Estd. 1985",
};

export const site = {
  name: "Santalum Aroma",
  descriptor: "Sandalwood Jewellery · Objects · Gifting · India",
  title: "Santalum Aroma — Red & Classic Sandalwood Jewellery from India",
  description:
    "Santalum Aroma is an Indian house of sandalwood jewellery, established 1985. Fine jewellery, beads and objects hand-finished from red sandalwood (Pterocarpus santalinus) and classic sandalwood (Santalum album). Opening soon.",
  // ISO date such as "2027-02-14T10:00:00+05:30". Leave empty to hide the countdown.
  launchDate: process.env.NEXT_PUBLIC_LAUNCH_DATE ?? "",
  contact: {
    // Fill these in (or set the env vars on Vercel). Empty values are hidden on the page.
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
    whatsapp: process.env.NEXT_PUBLIC_WHATSAPP ?? "", // digits only, with country code, e.g. 919800000000
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM ?? "",
    linkedin: process.env.NEXT_PUBLIC_LINKEDIN ?? "",
  },
};

export const hero = {
  eyebrow: "The Wood Jeweller · Estd. 1985",
  headline: ["Jewellery Time", "Cannot Repeat."],
  sub: "Fine jewellery and objects hand-finished from red and classic sandalwood. Every piece numbered. Every grain its own.",
  status: "Santalum Aroma opens soon",
  cta: "Join the Circle",
  secondary: "Meet the Material",
};

export const intro = {
  kicker: "Four thousand years found its way to you.",
  heading: "From the Heartwood.",
  body: [
    "Red sandalwood has a presence of its own. Dense. Deeply coloured. Distinctive in grain.",
    "Since 1985 we have worked with India's most remarkable woods. Now we shape them into jewellery: beads that warm in the hand, bracelets that carry a scent, pieces made to be worn every day and kept for generations.",
  ],
  coda: ["Made in small, considered steps.", "Presented without excess."],
};

export type Wood = {
  key: "red" | "white";
  label: string;
  botanical: string;
  family: string;
  line: string;
  facts: { k: string; v: string }[];
};

export const woods: { heading: string; intro: string; items: [Wood, Wood]; note: string } = {
  heading: "Two Woods. One Name.",
  intro:
    "They share a word, not a family. Red and classic sandalwood are botanically unrelated, and each brings something different to the piece you wear.",
  items: [
    {
      key: "red",
      label: "Red Sandalwood",
      botanical: "Pterocarpus santalinus",
      family: "Fabaceae · the legume family",
      line: "Worn for its colour. Deep red, dense, with a grain no two pieces share.",
      facts: [
        { k: "Origin", v: "Endemic to India, closely associated with the Eastern Ghats of Andhra Pradesh." },
        { k: "Character", v: "Dense heartwood in deep red and warm brown, with a distinctive grain." },
        { k: "In jewellery", v: "Statement beads, bracelets and carved pieces with a deep, lasting colour." },
        { k: "Status", v: "Regulated internationally under CITES Appendix II." },
      ],
    },
    {
      key: "white",
      label: "Classic Sandalwood",
      botanical: "Santalum album",
      family: "Santalaceae · the sandalwood family",
      line: "Worn for its scent. Golden, fragrant heartwood that perfumes the skin it touches.",
      facts: [
        { k: "Origin", v: "Native to the dry forests of southern India, long associated with Karnataka." },
        { k: "Character", v: "Pale golden heartwood, rich in santalol, with a warm, lasting fragrance." },
        { k: "In jewellery", v: "Malas and bracelets that release a soft fragrance as they warm." },
        { k: "Status", v: "Slow-growing and assessed as Vulnerable; harvest and trade are closely controlled." },
      ],
    },
  ],
  note: "Scroll to move between the two.",
};

export const principles = {
  heading: "Material. Craft. Restraint.",
  items: [
    {
      n: "I",
      label: "Material",
      title: "Nothing Artificial About Its Character.",
      body: "Grain, colour and density are gifts of the wood itself. We design around those qualities rather than disguise them.",
    },
    {
      n: "II",
      label: "Craft",
      title: "Made to Be Held.",
      body: "Every object begins with the material. Then comes proportion, touch, finish and use. Nothing more than necessary.",
    },
    {
      n: "III",
      label: "Restraint",
      title: "Beauty Without Excess.",
      body: "We believe precious materials deserve quiet design. Less ornament. More material. More meaning.",
    },
  ],
};

export const collections = {
  heading: "Made to Be Worn.",
  intro:
    "Not everything precious belongs behind glass. From everyday pieces to bespoke fine jewellery, each is cut from a single, recorded piece of heartwood and finished by hand.",
  items: [
    { title: "Fine Jewellery", body: "Necklaces, earrings and rings set with sandalwood, in brass and gold." },
    { title: "Bracelets", body: "Turned beads on silk and metal. The everyday piece, made to be lived in." },
    { title: "Beads & Malas", body: "Twenty-one, fifty-four, one hundred and eight. Quiet pieces for personal ritual." },
    { title: "Bespoke", body: "Commissioned pieces, numbered editions and heirloom work." },
    { title: "Gifting", body: "Each piece arrives in a sandalwood keepsake box, made to be kept, never thrown away." },
  ],
};

export const making = {
  heading: "From Piece to Object.",
  body: "We begin with what the material gives us. Pieces are selected, shaped, finished and inspected before they become part of the collection.",
  steps: ["Select", "Shape", "Finish", "Inspect", "Present"],
};

export const provenance = {
  heading: "Know What You Hold.",
  body: "For a material with a complex history, trust begins with knowing where it came from. We document the material we work with and maintain the relevant records for our products and batches.",
  records: ["Material", "Source", "Batch", "Processing", "Certification"],
  science: ["If there is evidence, we show it.", "If there isn't, we don't invent it."],
  responsibility:
    "Red sandalwood is not an ordinary commodity. That responsibility shapes how we think about sourcing, documentation, processing and trade.",
};

export const circle = {
  heading: "Stay Close to the Material.",
  body: "Join the Santalum Circle for the opening, new collections, material stories, studio notes and private previews.",
  coda: ["No noise.", "Just things worth knowing."],
  cta: "Join the Circle",
  success: "Thank you. You are in the Circle. We will write the moment Santalum Aroma opens.",
};

export const founder = {
  quote: "We don't want to make red sandalwood fashionable. We want to make people understand why it matters.",
  name: "Sarfaraz",
  role: "Founder, Santalum Aroma",
};

export const heritage = {
  eyebrow: "Since 1985",
  heading: "Four Decades With the Wood.",
  body: "Santalum Aroma has worked with sandalwood since 1985. Four decades of knowing the wood, its grain, its scent and its patience, now shaped into jewellery made to be worn and handed down.",
};

export const footer = {
  closing: ["Made with respect for the material.", "Designed for the life around it."],
  legal: "All pieces individually numbered and registered. Provenance documentation available on request.",
};

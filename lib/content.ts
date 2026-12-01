// All visible copy lives here so the client can edit wording without touching layout code.
// Source: "SANTULAM WEBSITE CONTENT", "Website Content – 1st Draft", brand vocabulary and
// brand building documents supplied by the client.

export const site = {
  name: "Santalum Maison",
  descriptor: "Red Sandalwood Objects · Jewellery · Gifting · India",
  title: "Santalum Maison — Red Sandalwood Objects, Jewellery & Gifting from India",
  description:
    "Santalum Maison is a contemporary Indian house built around the character of red sandalwood. Objects, jewellery and gifting crafted from Pterocarpus santalinus. Opening soon.",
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
  eyebrow: "Red Sandalwood · India",
  headline: ["Objects Time", "Cannot Repeat."],
  sub: "Contemporary objects shaped from the deep red heartwood of Pterocarpus santalinus.",
  status: "The Maison is opening soon",
  cta: "Join the Circle",
  secondary: "Meet the Material",
};

export const intro = {
  kicker: "Four thousand years found its way to you.",
  heading: "From the Heartwood.",
  body: [
    "Red sandalwood has a presence of its own. Dense. Deeply coloured. Distinctive in grain.",
    "We work with this remarkable Indian wood to create contemporary objects for everyday rituals, thoughtful gifting and personal collections.",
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
    "They share a word, not a family. Red and white sandalwood are botanically unrelated, and each asks to be understood on its own terms.",
  items: [
    {
      key: "red",
      label: "Red Sandalwood",
      botanical: "Pterocarpus santalinus",
      family: "Fabaceae · the legume family",
      line: "Valued for colour, density and grain rather than scent.",
      facts: [
        { k: "Origin", v: "Endemic to India, closely associated with the Eastern Ghats of Andhra Pradesh." },
        { k: "Character", v: "Dense heartwood in deep red and warm brown, with a distinctive grain." },
        { k: "Tradition", v: "Carving, instruments, natural colour and luxury objects." },
        { k: "Status", v: "Regulated internationally under CITES Appendix II." },
      ],
    },
    {
      key: "white",
      label: "White Sandalwood",
      botanical: "Santalum album",
      family: "Santalaceae · the sandalwood family",
      line: "Valued for the fragrant oil that forms slowly in its heartwood.",
      facts: [
        { k: "Origin", v: "Native to the dry forests of southern India, long associated with Karnataka." },
        { k: "Character", v: "Pale golden heartwood, rich in santalol, with a warm, lasting fragrance." },
        { k: "Tradition", v: "Attar, incense, ritual paste and perfumery." },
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
  heading: "Objects for Everyday Rituals.",
  intro:
    "Not everything precious belongs behind glass. Some things belong in your hand, on your desk, beside your coffee or in the hands of someone you want to remember.",
  items: [
    { title: "Beads & Malas", body: "Quiet objects for personal ritual." },
    { title: "Everyday Objects", body: "Keychains, coasters, desk objects and small pieces." },
    { title: "Powder & Material", body: "Carefully prepared, with clear information about origin and intended use." },
    { title: "Gifting", body: "Considered objects for personal and corporate occasions." },
    { title: "Jewellery", body: "Contemporary pieces developed around the natural character of the wood." },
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
  success: "Thank you. You are in the Circle. We will write when the Maison opens.",
};

export const founder = {
  quote: "We don't want to make red sandalwood fashionable. We want to make people understand why it matters.",
  name: "Sarafraz",
  role: "Founder, Santalum Maison",
};

export const footer = {
  closing: ["Made with respect for the material.", "Designed for the life around it."],
  legal: "All pieces individually numbered and registered. Provenance documentation available on request.",
};

// All visible copy lives here so the client can edit wording without touching layout code.
// Source: "SANTULAM WEBSITE CONTENT", "Website Content – 1st Draft", "Brand words" and the
// brand building documents supplied by the client. "Maison" has been replaced by "Santalum Aroma".
// Lines NOT from those documents (please have the client confirm):
//   - hero eyebrow "The Wood Jeweller · Estd. 1985" and the "Coming Soon" heading
//   - woods.intro and the Classic Sandalwood facts (general botanical facts)
//   - Classic Sandalwood now leads (client meeting): intro first line, "Why We Began", collections and
//     provenance mention classic sandalwood first; the founder quote says "sandalwood" (client doc said
//     "red sandalwood") — please confirm the quote wording with the founder.

export const brand = {
  name: "Santalum Aroma",
  wordmark: "SANTALUM AROMA",
  tagline: "Essence of Luxury Wood",
  established: "Estd. 1985",
};

export const site = {
  name: "Santalum Aroma",
  descriptor: "Sandalwood Jewellery · Objects · Gifting · From the Land of Toys, Channapatna",
  title: "Santalum Aroma — Classic Sandalwood & Red Sanders Wood Jewellery from India",
  description:
    "Santalum Aroma is an Indian house of sandalwood jewellery, established 1985. Fine jewellery, beads and objects hand-finished from classic sandalwood (Santalum album) and red sanders wood (Pterocarpus santalinus). Opening soon.",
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
  origin: "From the Land of Toys, Channapatna",
  eyebrow: "The Wood Jeweller · Estd. 1985",
  headline: ["Jewellery Time", "Cannot Repeat."],
  sub: "Contemporary jewellery and objects shaped from classic sandalwood, Santalum album, and red sanders wood, Pterocarpus santalinus. All pieces individually numbered and registered.",
  status: "Santalum Aroma opens soon",
  cta: "Join the Circle",
  secondary: "Meet the Material",
};

export const intro = {
  kicker: "Four thousand years found its way to you.",
  heading: "From the Heartwood.",
  body: [
    "Classic sandalwood has a presence of its own. Golden. Fragrant. Slow to form. Beside it, red sanders wood: dense, deeply coloured, distinctive in grain.",
    "We work with these remarkable Indian woods to create contemporary objects for everyday rituals, thoughtful gifting and personal collections.",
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
    "They share a word, not a family. Classic sandalwood and red sanders wood are botanically unrelated, and each brings something different to the piece you wear.",
  items: [
    {
      key: "white",
      label: "Classic Sandalwood",
      botanical: "Santalum album",
      family: "Santalaceae · the sandalwood family",
      line: "Fifteen years to form the oil you can smell from across a room.",
      facts: [
        { k: "Origin", v: "Native to the dry forests of southern India, long associated with Karnataka." },
        { k: "Character", v: "Pale golden heartwood, rich in santalol, with a warm, lasting fragrance." },
        { k: "Tradition", v: "Attar, incense and ritual, across centuries of Indian craft." },
        { k: "Status", v: "Slow-growing and assessed as Vulnerable; harvest and trade are closely controlled." },
      ],
    },
    {
      key: "red",
      label: "Red Sanders Wood",
      botanical: "Pterocarpus santalinus",
      family: "Fabaceae · the legume family",
      line: "Valued for its dense heartwood and characteristic deep red colour.",
      facts: [
        { k: "Origin", v: "Endemic to India, closely associated with the Eastern Ghats of Andhra Pradesh." },
        { k: "Character", v: "Dense heartwood in deep red and warm brown, with a distinctive grain." },
        { k: "Tradition", v: "From carving and instruments to colour and luxury objects." },
        { k: "Status", v: "Regulated internationally under CITES Appendix II." },
      ],
    }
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
    { title: "Jewellery", body: "Contemporary pieces developed around the natural character of the wood." },
    { title: "Beads & Malas", body: "Quiet objects for personal ritual." },
    { title: "Everyday Objects", body: "Keychains, coasters, desk objects and small pieces made from classic sandalwood and red sanders wood." },
    { title: "Powder & Material", body: "Carefully prepared classic sandalwood and red sanders wood products, with clear information about their origin and intended use." },
    { title: "Gifting", body: "Considered objects for personal and corporate occasions." },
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
    "Classic sandalwood and red sanders wood are not ordinary commodities. That responsibility shapes how we think about sourcing, documentation, processing and trade.",
};

export const circle = {
  heading: "Stay Close to the Material.",
  body: "Join the Santalum Circle for the opening, new collections, material stories, studio notes and private previews.",
  coda: ["No noise.", "Just things worth knowing."],
  cta: "Join the Circle",
  success: "Thank you. You are in the Circle. We will write the moment Santalum Aroma opens.",
};

export const founder = {
  quote: "We don't want to make sandalwood fashionable. We want to make people understand why it matters.",
  name: "Sarfaraz",
  role: "Founder, Santalum Aroma",
};

export const heritage = {
  eyebrow: "Since 1985 · Channapatna, the Land of Toys",
  heading: "Why We Began.",
  body: [
    "We began with a simple observation. A remarkable Indian material deserved better than being treated merely as a commodity.",
    "Santalum Aroma is our attempt to bring classic sandalwood and red sanders wood into contemporary life through thoughtful design, honest documentation and objects made to be lived with.",
  ],
  coda: ["Not to imitate the past.", "To carry it forward."],
};

// Why sandalwood is precious across faiths (written for this page; please have the client review).
export const faiths = {
  eyebrow: "Sacred across faiths",
  heading: "One Fragrance. Many Prayers.",
  intro:
    "Few materials are welcomed in so many places of prayer. For centuries, sandalwood has been part of how people worship, remember and celebrate. Its beads are counted in japa, tasbih and the rosary alike.",
  items: [
    {
      faith: "Hindu",
      title: "Chandan",
      body: "Sandalwood paste is offered to the deities in puja and abhishekam, worn as a tilak on the forehead, and its beads are counted in japa. Its cool fragrance is held to calm the mind for prayer.",
    },
    {
      faith: "Muslim",
      title: "Attar & the Sandal",
      body: "Fragrance holds an honoured place in Islamic tradition, and alcohol-free sandalwood attar is worn for prayer. At dargahs across India, the sandal ceremony of the Urs anoints the shrine with sandalwood paste, and tasbih beads are turned in remembrance.",
    },
    {
      faith: "Christian",
      title: "Rosary & Incense",
      body: "Sandalwood rosaries and crosses are carried in prayer, and its fragrance rises with incense in worship. Some scholars identify the precious almug wood of Solomon's temple with red sanders wood.",
    },
    {
      faith: "Buddhist & Jain",
      title: "Offering & Meditation",
      body: "Sandalwood incense and malas accompany meditation, and in Jain worship sandalwood paste is offered in the chandan puja, an emblem of calm and purity.",
    },
  ],
  coda: ["Many paths.", "One precious wood."],
};

// From the client's "Santulam Sandalwood Brand Building" document ("maison" → "house").
export const manifesto = {
  visionLabel: "Why we exist",
  vision: "To build India's first globally respected, design-led sandalwood luxury house.",
  missionLabel: "Our mission",
  mission: [
    "Transform authenticated sandalwood into collectible luxury objects.",
    "Build cultural capital rather than competing on commodities.",
  ],
  principlesLabel: "Core principles",
  principles: ["Authenticity over advertising.", "Craft over mass production."],
  positioningLabel: "Brand positioning",
  positioning: ["Rare Indian Material.", "Contemporary Global Design."],
  narrativeLabel: "Narrative",
  narrative: ["Heritage.", "Modern Luxury."],
};

export const philosophy = {
  label: "Design philosophy",
  words: ["Minimal.", "Timeless."],
  inspiredLabel: "Inspired by",
  inspired: ["Japanese simplicity", "Scandinavian restraint", "Indian craftsmanship"],
  architectureLabel: "Product architecture",
  architectureHeading: "One House. Five Levels.",
  levels: ["Powder", "Bracelets", "Jewellery", "Ritual Objects", "Furniture"],
};

// "Packaging philosophy" (brand building) + "Sandalwood Packaging – Construction Ideas" documents.
export const packaging = {
  label: "Packaging philosophy",
  heading: "Keep Forever. Never Throw Away.",
  body: "The packaging should not be treated as waste. Instead, it should function as a luxury object in its own right: a fragrant, handcrafted sandalwood keepsake that extends the value of the product long after purchase.",
  materialsLabel: "Packaging materials",
  materials: ["Handmade paper", "Natural cotton", "Brass", "FSC-certified wood", "Wax seal"],
  features: ["Natural sandalwood aroma", "Reusable heirloom box", "Hand-carved motifs", "Brass inlay", "Certificate compartment"],
};

// From the client's "Brand Vocabulary" document.
export const brandWords = [
  "Provenance",
  "Traceable",
  "Botanical",
  "Sensory",
  "Hand-finished",
  "Ritual",
  "Quiet Luxury",
  "Legacy",
  "Collectible",
  "Generational",
  "Unhurried",
  "Scarce",
  "Alive",
];

export const footer = {
  closing: ["Made with respect for the material.", "Designed for the life around it."],
  legal: "All pieces individually numbered and registered. Provenance documentation available on request.",
};

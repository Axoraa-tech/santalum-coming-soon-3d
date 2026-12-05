// All visible copy lives here so the client can edit wording without touching layout code.
// Sources: the client's website content drafts, brand vocabulary and brand building documents.
// Lines written for this page (please have the client confirm):
//   - intro facts row, the "Written into prayer" section, collections heading
//   - the founder quote says "sandalwood" (client doc said "red sandalwood")

export const brand = {
  name: "Santalum Aroma",
  wordmark: "SANTALUM AROMA",
  tagline: "Essence of Luxury Wood",
  established: "Estd. 1985",
};

export const site = {
  name: "Santalum Aroma",
  descriptor: "Sandalwood jewellery and objects · Channapatna, India",
  title: "Santalum Aroma: Sandalwood & Red Sanders Jewellery, Opening Soon",
  description:
    "Santalum Aroma is an Indian house of sandalwood jewellery, established 1985 in Channapatna. Jewellery, beads and objects hand-finished from classic sandalwood (Santalum album) and red sanders wood (Pterocarpus santalinus). Opening soon.",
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

/** The two woods, as the switch and the labels name them. */
export const woodNames = {
  white: { short: "Sandalwood", botanical: "Santalum album" },
  red: { short: "Red Sanders", botanical: "Pterocarpus santalinus" },
};

export const hero = {
  line: "Jewellery time cannot repeat.",
  word: "SANTALUM",
  status: "Opening soon",
  place: "Channapatna · since 1985",
  cta: "Join the Circle",
  labels: {
    white: { botanical: "Santalum album", detail: "Sandalwood beads, powder and oil" },
    red: { botanical: "Pterocarpus santalinus", detail: "Red sanders, the turned bowl" },
  },
};

export const intro = {
  heading: "From the heartwood.",
  body: [
    "Classic sandalwood is golden, fragrant and slow to form. Red sanders is dense and deeply coloured, with a grain all its own.",
    "We have worked these two Indian woods in Channapatna since 1985. Now we are shaping them into jewellery and objects made to be lived with.",
  ],
  facts: [
    { figure: "1985", label: "Founded in Channapatna, the Land of Toys" },
    { figure: "2", label: "Woods, botanically unrelated, one name" },
    { figure: "Every", label: "Piece individually numbered and registered" },
  ],
};

export type Wood = {
  key: "red" | "white";
  label: string;
  botanical: string;
  family: string;
  line: string;
  facts: { k: string; v: string }[];
};

export const woods: { heading: string; intro: string; items: [Wood, Wood] } = {
  heading: "Two woods, one name.",
  intro: "They share a word, not a family. Keep scrolling to move from one to the other.",
  items: [
    {
      key: "white",
      label: "Classic Sandalwood",
      botanical: "Santalum album",
      family: "Santalaceae, the sandalwood family",
      line: "Fifteen years to form the oil you can smell from across a room.",
      facts: [
        { k: "Origin", v: "The dry forests of southern India, long associated with Karnataka." },
        { k: "Character", v: "Pale golden heartwood, rich in santalol, with a warm, lasting fragrance." },
        { k: "Status", v: "Slow-growing and assessed as Vulnerable. Harvest and trade are closely controlled." },
      ],
    },
    {
      key: "red",
      label: "Red Sanders Wood",
      botanical: "Pterocarpus santalinus",
      family: "Fabaceae, the legume family",
      line: "Valued for its dense heartwood and deep red colour, not for scent.",
      facts: [
        { k: "Origin", v: "Endemic to India, in the Eastern Ghats of Andhra Pradesh." },
        { k: "Character", v: "Dense heartwood in deep red and warm brown, with a distinctive grain." },
        { k: "Status", v: "Regulated internationally under CITES Appendix II." },
      ],
    },
  ],
};

// Where sandalwood is named in scripture and rite. Every reference here is checkable; please
// keep it that way if the wording changes. (The Bhagavad Gita and the Quran do not name
// sandalwood, so they are not quoted.)
export const scriptures = {
  heading: "Written into prayer.",
  intro:
    "Few materials are named in so many holy texts and rites. A few of the places sandalwood appears, in the words of each tradition.",
  items: [
    {
      tradition: "Hindu",
      source: "A Sanskrit subhashita",
      original: "चन्दनं शीतलं लोके चन्दनादपि चन्द्रमाः",
      text: "Sandalwood is cool in this world, and the moon is cooler still. Cooler than both is the company of the good.",
      note: "In puja, sandal paste is offered to the deity and worn as tilak.",
    },
    {
      tradition: "The Bible",
      source: "1 Kings 10:11–12",
      original: "",
      text: "Hiram's ships brought almug wood from Ophir, and King Solomon made of it pillars for the temple, and harps and lyres for the singers.",
      note: "Many scholars take almug to be red sanders.",
    },
    {
      tradition: "Buddhist",
      source: "Dhammapada, verse 54",
      original: "",
      text: "The scent of flowers, of sandalwood or jasmine, does not travel against the wind. The fragrance of the good travels in every direction.",
      note: "",
    },
    {
      tradition: "Sufi",
      source: "The Urs at the dargah",
      original: "",
      text: "At many dargahs in India the Urs opens with the sandal ceremony, when sandalwood paste is carried in procession and laid on the saint's tomb.",
      note: "",
    },
    {
      tradition: "Jain",
      source: "The eightfold puja",
      original: "",
      text: "Chandan puja, the offering of sandalwood paste, is one of the eight offerings of the ashtaprakari puja.",
      note: "",
    },
  ],
};

export const collections = {
  heading: "Made to be worn, and kept.",
  intro:
    "Not everything precious belongs behind glass. Some things belong on your wrist, on your desk, or in the hands of someone you want to remember.",
  items: [
    { title: "Jewellery", body: "Contemporary pieces shaped around the natural character of the wood." },
    { title: "Beads & malas", body: "Quiet objects for personal ritual." },
    { title: "Everyday objects", body: "Keychains, coasters and desk pieces in both woods." },
    { title: "Powder & material", body: "Prepared with clear information about origin and intended use." },
    { title: "Gifting", body: "Considered objects for personal and corporate occasions." },
  ],
};

export const craft = {
  heading: "Material, craft, restraint.",
  items: [
    { label: "Material", body: "Grain, colour and density are gifts of the wood. We design around them, never over them." },
    { label: "Craft", body: "Proportion, touch and finish. Every object begins with the material and is made to be held." },
    { label: "Restraint", body: "Precious materials deserve quiet design. Less ornament, more material, more meaning." },
  ],
  steps: ["Select", "Shape", "Finish", "Inspect", "Present"],
};

export const keepsake = {
  heading: "Keep the box forever.",
  body: "Every piece arrives in a fragrant sandalwood keepsake box with brass hinges, a velvet lining and a compartment for its record. Made to be kept, never thrown away.",
  recordLabel: "Each piece carries a record of",
  records: ["Material", "Source", "Batch", "Processing", "Certification"],
  science: ["If there is evidence, we show it.", "If there isn't, we don't invent it."],
};

export const heritage = {
  heading: "Since 1985.",
  body: "We began with a simple observation: a remarkable Indian material deserved better than being traded as a commodity. Santalum Aroma brings classic sandalwood and red sanders into contemporary life, with honest records and objects made to be lived with.",
  coda: ["Not to imitate the past.", "To carry it forward."],
};

export const founder = {
  quote: "We don't want to make sandalwood fashionable. We want people to understand why it matters.",
  name: "Sarfaraz",
  role: "Founder, Santalum Aroma",
};

export const circle = {
  heading: "Stay close to the material.",
  body: "Join the Santalum Circle for the opening, new collections, material stories and private previews.",
  coda: "No noise. Just things worth knowing.",
  cta: "Join the Circle",
  success: "Thank you. You are in the Circle. We will write the moment Santalum Aroma opens.",
};

export const footer = {
  closing: ["Made with respect for the material.", "Designed for the life around it."],
  legal: "All pieces individually numbered and registered. Provenance documentation available on request.",
};

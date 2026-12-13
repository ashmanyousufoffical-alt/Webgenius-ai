/** Fallback copy and colour helpers: port of backend/app/ai/copy.py (sample generator only). */

export const BUSINESS_TYPES = [
  "business", "bakery", "restaurant", "portfolio", "agency", "ecommerce", "education", "blog", "personal", "other",
] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];
export const DESIGN_STYLES = ["modern", "minimal", "elegant", "playful", "bold", "professional"] as const;
export type DesignStyle = (typeof DESIGN_STYLES)[number];

type Pairs = [string, string][];
interface TextSet {
  tagline: string;
  subtitle: string;
  about: string;
  cta_text: string;
  items: Pairs;
  products: Pairs;
  faqs: Pairs;
}

const BASE: TextSet = {
  tagline: "Welcome to {name}",
  subtitle: "We help our customers with friendly, reliable service and careful attention to detail.",
  about:
    "{name} was started with a simple goal: to do great work and treat every customer well. " +
    "Tell your story here: who you are, what you care about, and what makes you different.",
  cta_text: "Get in touch",
  items: [
    ["Quality you can trust", "We take pride in every detail of what we deliver."],
    ["Friendly support", "Real people who answer your questions quickly."],
    ["Fair and transparent", "Clear pricing with no surprises."],
  ],
  products: [
    ["Featured item one", "A short description of this product or offer."],
    ["Featured item two", "A short description of this product or offer."],
    ["Featured item three", "A short description of this product or offer."],
  ],
  faqs: [
    ["How can I get in touch?", "Use the contact details below and we will reply as soon as we can."],
    ["Where are you based?", "Add your location and opening hours in the contact section."],
  ],
};

const TYPES: Record<string, Partial<TextSet>> = {
  bakery: {
    tagline: "Fresh bread and pastries, baked every morning",
    subtitle: "{name} bakes with care, using simple ingredients and recipes made from scratch.",
    about:
      "{name} is a small bakery where every loaf and pastry is made by hand each morning. " +
      "We love simple ingredients, slow fermentation and sharing something warm with our neighbours.",
    cta_text: "Order now",
    items: [
      ["Baked fresh daily", "Everything leaves the oven the same morning you enjoy it."],
      ["Honest ingredients", "Real butter, real flour and no shortcuts."],
      ["Made for celebrations", "Custom cakes and boxes for birthdays and gatherings."],
    ],
    products: [
      ["Sourdough loaf", "Crusty outside, soft inside."],
      ["Butter croissant", "Flaky layers baked golden."],
      ["Celebration cake", "Made to order for your occasion."],
    ],
    faqs: [
      ["Can I order a custom cake?", "Yes. Message us a few days ahead with your date and ideas."],
      ["Do you offer delivery?", "Ask us about delivery and pickup options in your area."],
    ],
  },
  restaurant: {
    tagline: "Good food, good company",
    subtitle: "{name} serves honest, flavourful dishes made with fresh ingredients.",
    about:
      "At {name} we cook food we are proud of and serve it in a welcoming room. " +
      "Come hungry, bring friends, and stay a while.",
    cta_text: "Book a table",
    items: [
      ["Fresh ingredients", "Seasonal produce prepared the day it arrives."],
      ["Warm atmosphere", "A relaxed place for family dinners and nights out."],
      ["Catering and events", "Let us feed your next gathering."],
    ],
    products: [
      ["House special", "Our most loved dish."],
      ["Chef's seasonal plate", "Changes with the best ingredients of the week."],
      ["Sweet finish", "A dessert to end the meal."],
    ],
    faqs: [
      ["Do I need to book?", "Booking is recommended for evenings and weekends."],
      ["Do you cater for dietary needs?", "Tell us about allergies and we will help you choose."],
    ],
  },
  portfolio: {
    tagline: "Thoughtful work, carefully made",
    subtitle: "A selection of projects by {name}.",
    about:
      "I am {name}. I turn ideas into clear, well-made work. " +
      "Here you can see what I do, how I work and how to start a project together.",
    cta_text: "Work with me",
    items: [
      ["Clear process", "From first conversation to final delivery, you know what happens next."],
      ["Attention to detail", "Small decisions add up to work that feels right."],
      ["Reliable delivery", "Honest timelines and regular updates."],
    ],
    products: [
      ["Project one", "A short description of this project and your role."],
      ["Project two", "A short description of this project and your role."],
      ["Project three", "A short description of this project and your role."],
    ],
    faqs: [
      ["What do you work on?", "Describe the kinds of projects you take on."],
      ["How do we start?", "Send a message with a few details and I will reply soon."],
    ],
  },
  agency: {
    tagline: "We help brands grow with ideas that work",
    subtitle: "{name} is a team of strategists, designers and developers.",
    about:
      "{name} partners with ambitious teams to plan, design and launch work that moves the needle. " +
      "We keep things simple, collaborative and focused on results.",
    cta_text: "Start a project",
    items: [
      ["Strategy", "Clear goals and a plan to reach them."],
      ["Design", "Brand and digital experiences people remember."],
      ["Development", "Fast, dependable websites and apps."],
    ],
    products: [
      ["Case study one", "What we did and what changed for the client."],
      ["Case study two", "What we did and what changed for the client."],
      ["Case study three", "What we did and what changed for the client."],
    ],
    faqs: [
      ["How do projects start?", "With a short call to understand your goals."],
      ["How long does a project take?", "It depends on scope. We share a timeline up front."],
    ],
  },
  ecommerce: {
    tagline: "Products you will love, delivered to your door",
    subtitle: "Shop the {name} collection, chosen with care.",
    about:
      "{name} started from a love of good products and a wish to make buying them easy. " +
      "We choose every item carefully and stand behind it.",
    cta_text: "Shop now",
    items: [
      ["Fast delivery", "Quick dispatch and tracked shipping."],
      ["Easy returns", "Changed your mind? We will make it right."],
      ["Secure checkout", "Pay with confidence."],
    ],
    products: [
      ["Bestseller", "Our most popular product."],
      ["New arrival", "Just in and ready to ship."],
      ["Customer favourite", "Loved by the people who buy it."],
    ],
    faqs: [
      ["How long does delivery take?", "Add your delivery times here."],
      ["What is your returns policy?", "Add your returns policy here."],
    ],
  },
  education: {
    tagline: "Learn something new, at your own pace",
    subtitle: "{name} offers clear, practical learning for curious people.",
    about:
      "{name} exists to make learning approachable. " +
      "Our teachers explain things simply, and our courses focus on skills you can use.",
    cta_text: "Enrol today",
    items: [
      ["Experienced teachers", "Learn from people who know the subject well."],
      ["Flexible schedules", "Fit learning around your life."],
      ["Practical projects", "Apply what you learn straight away."],
    ],
    products: [
      ["Beginner course", "Start from the basics with confidence."],
      ["Intermediate course", "Build on what you know."],
      ["Workshop", "A focused session on one topic."],
    ],
    faqs: [
      ["Who are the courses for?", "Describe who your learners are."],
      ["How do I enrol?", "Use the contact details below to get started."],
    ],
  },
  blog: {
    tagline: "Stories, ideas and notes from {name}",
    subtitle: "Thoughts on the things I care about, written for curious readers.",
  },
  personal: {
    tagline: "Hi, I am {name}",
    subtitle: "A little about me and the things I am working on.",
    cta_text: "Say hello",
  },
};

const TYPE_COLORS: Record<string, string> = {
  bakery: "#b45309", restaurant: "#b91c1c", portfolio: "#0f766e",
  agency: "#6d28d9", ecommerce: "#be185d", education: "#1d4ed8",
};

export const COLOR_WORDS: Record<string, string> = {
  purple: "#6d28d9", violet: "#7c3aed", lavender: "#8b5cf6", indigo: "#4338ca",
  blue: "#2563eb", navy: "#1e3a8a", sky: "#0369a1", teal: "#0f766e",
  green: "#15803d", emerald: "#047857", olive: "#4d7c0f", mint: "#047857",
  yellow: "#a16207", gold: "#a16207", orange: "#c2410c", red: "#b91c1c",
  maroon: "#9f1239", pink: "#be185d", rose: "#be123c", brown: "#92400e",
  black: "#111827", gray: "#475569", grey: "#475569",
  white: "#ffffff", cream: "#fbf6ee", beige: "#f5ecd9", ivory: "#fffbeb",
};
const LIGHT_WORDS = new Set(["white", "cream", "beige", "ivory"]);

const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const cps = (s: string, n: number) => Array.from(s).slice(0, n).join("");

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrastRatio(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (la + 0.05) / (lb + 0.05);
}

/** Darken `color` until text of `against` colour is readable on it. */
export function ensureContrast(color: string, against = "#ffffff", minimum = 4.5): string {
  let c = color.toLowerCase();
  for (let i = 0; i < 30; i++) {
    if (contrastRatio(c, against) >= minimum) return c;
    const [r, g, b] = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
    const h = (n: number) => Math.trunc(n * 0.9).toString(16).padStart(2, "0");
    c = `#${h(r)}${h(g)}${h(b)}`;
  }
  return c;
}

/** Pull (primary, background) out of free text like "purple and cream". */
export function parseColors(text: string): [string | null, string | null] {
  const found: string[] = [];
  for (const word of text.toLowerCase().match(/[a-z]+/g) ?? []) {
    if (has(COLOR_WORDS, word) && !found.includes(word)) found.push(word);
  }
  const primary = found.find((w) => !LIGHT_WORDS.has(w));
  const background = found.find((w) => LIGHT_WORDS.has(w));
  return [primary ? COLOR_WORDS[primary] : null, background ? COLOR_WORDS[background] : null];
}

export const defaultPrimary = (type: string) => (has(TYPE_COLORS, type) ? TYPE_COLORS[type] : "#6d28d9");

export interface CopyDeck {
  primary_color: string | null;
  background_color: string | null;
  tagline: string;
  subtitle: string;
  about: string;
  cta_text: string;
  items: { title: string; text: string }[];
  products: { name: string; description: string; price: string }[];
  faqs: { question: string; answer: string }[];
}

export function fallbackDeck(name: string, businessType: string): CopyDeck {
  const data: TextSet = { ...BASE, ...(TYPES[businessType] ?? {}) } as TextSet;
  const fmt = (s: string) => s.split("{name}").join(name);
  // The sample generator's output goes through the same trimming/limits as AI text.
  return {
    primary_color: null,
    background_color: null,
    tagline: cps(fmt(data.tagline).trim(), 120),
    subtitle: cps(fmt(data.subtitle).trim(), 400),
    about: cps(fmt(data.about).trim(), 1200),
    cta_text: cps(data.cta_text.trim(), 40),
    items: data.items.slice(0, 6).map(([t, x]) => ({ title: cps(t.trim(), 120), text: cps(x.trim(), 400) })),
    products: data.products.slice(0, 6).map(([n, d]) => ({ name: cps(n.trim(), 120), description: cps(d.trim(), 400), price: "" })),
    faqs: data.faqs.slice(0, 6).map(([q, a]) => ({ question: cps(q.trim(), 120), answer: cps(a.trim(), 400) })),
  };
}

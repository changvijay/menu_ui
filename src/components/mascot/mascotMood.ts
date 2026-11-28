// Pixel, the site mascot: which face to show, and what to say when clicked.
// Ported from ChangMarketReport (originally the CMS landing page). Lines rewritten for the café menu site.

export const MASCOT_NAME = "Pixel";

export type Mood =
  | "clicked" | "dizzy" | "shy" | "excited" | "surprised" | "sleepy" | "playful"
  | "wow" | "love" | "thinking" | "happy";

export type Section = "menu" | "checkout" | "orders" | "profile" | "about" | "contact" | "other";

export const CLICK_MS = 2500; // happy face after a click
export const SLEEP_MS = 10000; // no pointer or scroll for this long: falls asleep
export const SURPRISE_MS = 700; // quick surprised blink on waking

export interface MoodState {
  now: number;
  clickedAt: number; // -Infinity when never clicked
  lastActivity: number; // last pointer move or scroll
  wokeAt: number; // when it last woke from sleep
  overMascot: boolean;
  overCta: boolean;
  fastPointer: boolean;
  dizzy: boolean; // just did a flip after the mouse was shaken
  section: Section;
}

const SECTION_MOOD: Partial<Record<Section, Mood>> = {
  checkout: "wow",
  orders: "thinking",
  about: "love",
};

/**
 * Highest priority first: a click, a dizzy flip, being caught, a button, sleep, waking,
 * a fast chase, then the page on screen.
 */
export function pickMood(s: MoodState): Mood {
  if (s.now - s.clickedAt < CLICK_MS) return "clicked";
  if (s.dizzy) return "dizzy";
  if (s.overMascot) return "shy";
  if (s.overCta) return "excited";
  if (s.now - s.lastActivity >= SLEEP_MS) return "sleepy";
  if (s.now - s.wokeAt < SURPRISE_MS) return "surprised";
  if (s.fastPointer) return "playful";
  return SECTION_MOOD[s.section] ?? "happy";
}

/**
 * The mouse was shaken: at least four left/right direction changes at speed within the window.
 * `turns` holds the times of recent direction changes.
 */
export function isShake(turns: number[], now: number, windowMs = 900): boolean {
  return turns.filter((t) => now - t <= windowMs).length >= 4;
}

export const LINES: Record<Section, string[]> = {
  menu: [
    `Hi, I am ${MASCOT_NAME}. I have read the whole menu. Twice.`,
    "Pick a category up top to jump straight to it.",
    "Robots cannot drink chai. Please have one for me.",
    "Tap any dish to see what goes into it, allergens too.",
  ],
  checkout: [
    "Almost there. Check your table number before you order.",
    "Your order goes straight to the kitchen. No waiting for a waiter.",
    "Double-check the quantities. I always count twice.",
  ],
  orders: [
    "The kitchen updates your order live. I am watching it too.",
    "Status changes show up here on their own. No need to refresh.",
    "Good food takes a few minutes. I am patient, are you?",
  ],
  profile: [
    "This is your corner. Your details live here.",
    "Your past orders are one tap away.",
  ],
  about: [
    "This is the story of the place. I live here too.",
    "Grab a coupon code from the offers. I will not tell anyone.",
    "Opening hours are at the bottom. I never close.",
  ],
  contact: [
    "Questions or feedback? The team reads every message.",
    "You can call too. I would, but I have no hands.",
  ],
  other: [
    `Hi, I am ${MASCOT_NAME}. Press me any time for a tip.`,
    "I follow your cursor. It is my favourite toy.",
    "Scroll on, I will keep watch.",
  ],
};

/** The line for the n-th click (0 based) on a page. Every third click also offers a page link. */
export function lineFor(section: Section, clickIndex: number): { text: string; showCta: boolean } {
  const lines = LINES[section] ?? LINES.other;
  const i = ((clickIndex % lines.length) + lines.length) % lines.length;
  return { text: lines[i], showCta: clickIndex % 3 === 2 };
}

const KNOWN = ["checkout", "orders", "profile", "about", "contact", "auth", "admin"];

/** Maps a route to a mascot section. "/" and "/:tableNumber" (QR entry) are the menu. */
export function sectionFromPath(path: string): Section {
  const first = path.split("/").filter(Boolean)[0];
  if (!first) return "menu";
  if (first === "checkout") return "checkout";
  if (first === "orders") return "orders";
  if (first === "profile") return "profile";
  if (first === "about") return "about";
  if (first === "contact") return "contact";
  if (!KNOWN.includes(first) && path.split("/").filter(Boolean).length === 1) return "menu";
  return "other";
}

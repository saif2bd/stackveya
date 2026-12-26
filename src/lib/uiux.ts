/**
 * UI/UX Studio model (pure, unit-tested): multi-screen low-fidelity wireframes that become a
 * clickable prototype by linking elements to screens.
 */
export const elementTypes = ["header", "nav", "heading", "text", "button", "input", "image", "card", "list", "footer", "divider", "icon"] as const;
export type ElType = (typeof elementTypes)[number];
export type El = { id: string; type: ElType; x: number; y: number; w: number; h: number; label: string; link: string };
export type Device = "mobile" | "desktop";
export type Screen = { id: string; name: string; device: Device; elements: El[] };
export type UiuxDoc = { version: 1; title: string; start: string; screens: Screen[] };

export const frameSize: Record<Device, { w: number; h: number }> = { mobile: { w: 390, h: 760 }, desktop: { w: 1200, h: 760 } };
export const GRID = 8;
export const MAX_SCREENS = 20, MAX_ELEMENTS = 120;

export const elementInfo: Record<ElType, { label: string; w: number; h: number; text: string; linkable: boolean }> = {
  header: { label: "Header bar", w: 1, h: 64, text: "Logo", linkable: false },
  nav: { label: "Navigation", w: 1, h: 48, text: "Home · Book · Profile", linkable: true },
  heading: { label: "Heading", w: 0.7, h: 48, text: "Page heading", linkable: false },
  text: { label: "Paragraph", w: 0.8, h: 64, text: "Short description text", linkable: false },
  button: { label: "Button", w: 0.4, h: 48, text: "Continue", linkable: true },
  input: { label: "Input field", w: 0.85, h: 48, text: "Email", linkable: false },
  image: { label: "Image", w: 0.85, h: 160, text: "Image", linkable: false },
  card: { label: "Card", w: 0.85, h: 120, text: "Card title", linkable: true },
  list: { label: "List", w: 0.85, h: 144, text: "Item one\nItem two\nItem three", linkable: true },
  footer: { label: "Footer", w: 1, h: 56, text: "© 2027 Project", linkable: false },
  divider: { label: "Divider", w: 0.85, h: 8, text: "", linkable: false },
  icon: { label: "Icon", w: 0, h: 40, text: "★", linkable: true },
};

export const snap = (v: number) => Math.round(v / GRID) * GRID;
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
let counter = 0;
export const uid = (p = "e") => `${p}${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** Keeps an element fully inside its frame, on the grid, with a minimum size. */
export function fit(el: El, device: Device): El {
  const f = frameSize[device];
  const w = clamp(snap(el.w), GRID * 2, f.w), h = clamp(snap(el.h), GRID, f.h);
  return { ...el, w, h, x: clamp(snap(el.x), 0, f.w - w), y: clamp(snap(el.y), 0, f.h - h) };
}

export function makeElement(type: ElType, device: Device, y: number): El {
  const f = frameSize[device], info = elementInfo[type];
  const w = info.w === 0 ? 40 : info.w === 1 ? f.w : Math.round(f.w * info.w);
  const x = info.w === 1 ? 0 : (f.w - w) / 2;
  return fit({ id: uid(), type, x, y, w, h: info.h, label: info.text, link: "" }, device);
}

/** The next free vertical position below existing elements. */
export function nextY(screen: Screen): number {
  return screen.elements.reduce((m, e) => Math.max(m, e.y + e.h + GRID * 2), GRID * 2);
}

export function newScreen(name: string, device: Device): Screen { return { id: uid("s"), name, device, elements: [] }; }

/** Prototype checks: links to missing screens, screens nobody can reach from the start screen. */
export function prototypeIssues(doc: UiuxDoc): string[] {
  const ids = new Set(doc.screens.map(s => s.id));
  const issues: string[] = [];
  for (const s of doc.screens) for (const e of s.elements) if (e.link && !ids.has(e.link)) issues.push(`“${e.label || e.type}” on ${s.name} links to a deleted screen.`);
  const reach = new Set<string>(); const queue = ids.has(doc.start) ? [doc.start] : [];
  while (queue.length) { const id = queue.shift()!; if (reach.has(id)) continue; reach.add(id); for (const e of doc.screens.find(s => s.id === id)!.elements) if (e.link && ids.has(e.link)) queue.push(e.link); }
  for (const s of doc.screens) if (!reach.has(s.id)) issues.push(`${s.name} cannot be reached from the start screen.`);
  return issues;
}

const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
export function sanitizeUiux(input: unknown): UiuxDoc | null {
  if (!input || typeof input !== "object") return null;
  const x = input as Record<string, unknown>;
  if (!Array.isArray(x.screens)) return null;
  const screens: Screen[] = x.screens.slice(0, MAX_SCREENS).filter(s => s && typeof s === "object").map(raw => {
    const s = raw as Record<string, unknown>;
    const device: Device = s.device === "desktop" ? "desktop" : "mobile";
    const elements = (Array.isArray(s.elements) ? s.elements : []).slice(0, MAX_ELEMENTS).filter(e => e && typeof e === "object" && (elementTypes as readonly string[]).includes((e as El).type))
      .map(raw2 => { const e = raw2 as Record<string, unknown>; return fit({ id: str(e.id, 40) || uid(), type: e.type as ElType, x: num(e.x), y: num(e.y), w: num(e.w), h: num(e.h), label: str(e.label, 300), link: str(e.link, 40) }, device); });
    return { id: str(s.id, 40) || uid("s"), name: str(s.name, 60) || "Screen", device, elements };
  });
  if (!screens.length) return null;
  const start = typeof x.start === "string" && screens.some(s => s.id === x.start) ? x.start : screens[0].id;
  return { version: 1, title: str(x.title, 120), start, screens };
}

function el(type: ElType, x: number, y: number, w: number, h: number, label: string, link = ""): El { return { id: uid(), type, x, y, w, h, label, link }; }
export const uiuxTemplates: { id: string; title: string; make: () => UiuxDoc }[] = [
  { id: "booking-mobile", title: "Booking app (mobile, 3 screens)", make: () => {
    const home = newScreen("Home", "mobile"), slots = newScreen("Choose a slot", "mobile"), done = newScreen("Confirmation", "mobile");
    home.elements = [el("header", 0, 0, 390, 64, "UniCare"), el("heading", 24, 96, 342, 48, "Book an appointment"), el("text", 24, 152, 342, 48, "Counselling, health and career services"),
      el("card", 24, 224, 342, 112, "Counselling", slots.id), el("card", 24, 352, 342, 112, "Health clinic", slots.id), el("nav", 0, 704, 390, 56, "Home · Bookings · Profile")];
    slots.elements = [el("header", 0, 0, 390, 64, "← Counselling", home.id), el("heading", 24, 88, 342, 40, "Monday 13 Jan"), el("list", 24, 144, 342, 192, "09:00 — free\n10:00 — free\n11:00 — taken\n14:00 — free"),
      el("button", 24, 640, 342, 48, "Book 10:00", done.id)];
    done.elements = [el("icon", 175, 160, 40, 40, "✓"), el("heading", 24, 224, 342, 48, "You're booked!"), el("text", 24, 280, 342, 64, "Counselling, Monday 13 Jan at 10:00. A confirmation email is on its way."),
      el("button", 24, 640, 342, 48, "Back to home", home.id)];
    return { version: 1, title: "Booking app", start: home.id, screens: [home, slots, done] };
  } },
  { id: "portfolio-desktop", title: "Portfolio (desktop, 2 screens)", make: () => {
    const home = newScreen("Home", "desktop"), project = newScreen("Project", "desktop");
    home.elements = [el("header", 0, 0, 1200, 64, "Aina Rahman"), el("nav", 720, 8, 456, 48, "Projects · About · Contact"), el("heading", 80, 120, 640, 64, "Web developer & designer"),
      el("text", 80, 192, 560, 64, "I build accessible websites for small businesses."), el("button", 80, 272, 192, 48, "View projects", project.id), el("image", 760, 112, 360, 248, "Photo"),
      el("card", 80, 408, 320, 200, "Bakery website", project.id), el("card", 440, 408, 320, 200, "Clinic booking", project.id), el("card", 800, 408, 320, 200, "Club portal", project.id), el("footer", 0, 704, 1200, 56, "© 2027 Aina Rahman")];
    project.elements = [el("header", 0, 0, 1200, 64, "← Back", home.id), el("heading", 80, 104, 800, 56, "Bakery website"), el("image", 80, 176, 640, 320, "Screenshot"),
      el("text", 760, 176, 360, 160, "Problem, solution, tools used and what I learned."), el("button", 760, 352, 200, 48, "Live site"), el("footer", 0, 704, 1200, 56, "© 2027 Aina Rahman")];
    return { version: 1, title: "Portfolio", start: home.id, screens: [home, project] };
  } },
];

export function blankUiux(): UiuxDoc { const s = newScreen("Screen 1", "mobile"); return { version: 1, title: "", start: s.id, screens: [s] }; }

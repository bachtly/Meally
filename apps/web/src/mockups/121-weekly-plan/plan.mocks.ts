/** Mock data for the issue 121 mockups. Made-up dishes and places only. */

export type MockKind = "cook" | "eatOut" | "note";
export type MockMeal = "Breakfast" | "Lunch" | "Dinner" | "Snack";

export interface MockEntry {
  id: string;
  meal: MockMeal;
  kind: MockKind;
  name: string;
  place?: string;
}

export interface MockDay {
  date: string;
  label: string;
  today?: boolean;
  entries: MockEntry[];
}

export interface MockDish {
  id: string;
  name: string;
  place?: string;
  location?: string;
  note?: string;
}

export const dishes: MockDish[] = [
  { id: "d1", name: "Beef pho", place: "Pho Corner", location: "12 Market St" },
  { id: "d2", name: "Margherita pizza", place: "Forno Rosso", location: "88 Harbour Rd", note: "Ask for extra basil" },
  { id: "d3", name: "Chicken rice", place: "Hawker stall 21" },
  { id: "d4", name: "Banh mi", place: "Lucky Bakery", location: "3 Lane 7" },
  { id: "d5", name: "Sushi set", place: "Kumo", location: "Level 2, Riverside Mall" },
];

export const recipes = ["Lemon garlic salmon", "Veggie stir-fry", "Overnight oats", "Tomato soup", "Chicken curry"];

export const week: MockDay[] = [
  {
    date: "2026-11-30",
    label: "Monday 30 Nov",
    today: true,
    entries: [
      { id: "e1", meal: "Breakfast", kind: "cook", name: "Overnight oats" },
      { id: "e2", meal: "Dinner", kind: "cook", name: "Lemon garlic salmon" },
    ],
  },
  {
    date: "2026-12-01",
    label: "Tuesday 1 Dec",
    entries: [
      { id: "e3", meal: "Lunch", kind: "eatOut", name: "Beef pho", place: "Pho Corner" },
      { id: "e4", meal: "Dinner", kind: "cook", name: "Veggie stir-fry" },
    ],
  },
  {
    date: "2026-12-02",
    label: "Wednesday 2 Dec",
    entries: [
      { id: "e5", meal: "Lunch", kind: "eatOut", name: "Chicken rice", place: "Hawker stall 21" },
      { id: "e6", meal: "Dinner", kind: "eatOut", name: "Sushi set", place: "Kumo" },
    ],
  },
  { date: "2026-12-03", label: "Thursday 3 Dec", entries: [{ id: "e7", meal: "Dinner", kind: "note", name: "Leftovers" }] },
  {
    date: "2026-12-04",
    label: "Friday 4 Dec",
    entries: [{ id: "e8", meal: "Dinner", kind: "eatOut", name: "Margherita pizza", place: "Forno Rosso" }],
  },
  { date: "2026-12-05", label: "Saturday 5 Dec", entries: [] },
  { date: "2026-12-06", label: "Sunday 6 Dec", entries: [{ id: "e9", meal: "Dinner", kind: "cook", name: "Chicken curry" }] },
];

/** A Maps search link (Google Maps URLs, `api=1` plus an encoded query). */
export function mapLink(d: MockDish): string {
  const q = [d.place ?? d.name, d.location].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** Cook, Eat out or Mixed, from the entries (notes don't count). */
export function dayKind(entries: MockEntry[]): "Cook" | "Eat out" | "Mixed" | null {
  const cook = entries.some((e) => e.kind === "cook");
  const out = entries.some((e) => e.kind === "eatOut");
  if (cook && out) return "Mixed";
  if (cook) return "Cook";
  if (out) return "Eat out";
  return null;
}

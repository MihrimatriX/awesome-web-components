import type { Category, ShowcaseItem } from "../showcase/types";
import { CATEGORIES } from "../showcase/types";
import { showcaseItems } from "../showcaseItems";

/** Size the still pictures are taken at; the live card draws the same size, scaled down. */
export const POSTER_WIDTH = 720;
export const POSTER_HEIGHT = 450;

export const posterUrl = (slug: string) => `${import.meta.env.BASE_URL}posters/${slug}.webp`;

/** Lower case without accents, so "cizim" finds "Çizim" and "Işık" is found by "isik". */
export function plain(text: string): string {
  return text.toLocaleLowerCase("tr").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ı", "i");
}

const searchable = new Map(
  showcaseItems.map((item) => [
    item.slug,
    plain(
      [item.title, item.original, item.exportName, item.type, item.category, item.description].join(
        " ",
      ),
    ),
  ]),
);

export function searchItems(query: string): ShowcaseItem[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return showcaseItems.filter((item) =>
    words.every((word) => searchable.get(item.slug)?.includes(word)),
  );
}

export const itemBySlug = (slug: string): ShowcaseItem | undefined =>
  showcaseItems.find((item) => item.slug === slug);

export interface Section {
  name: Category;
  /** Anchor of the section. The prefix keeps it apart from the component slugs. */
  id: string;
  items: ShowcaseItem[];
}

export const sections: Section[] = CATEGORIES.map((name) => ({
  name,
  id: `k-${plain(name).replaceAll(" ", "-")}`,
  items: showcaseItems.filter((item) => item.category === name),
})).filter((section) => section.items.length > 0);

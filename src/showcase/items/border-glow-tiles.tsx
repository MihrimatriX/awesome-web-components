import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "border-glow-tiles",
  title: "Border Glow Tiles",
  original: "Işıklı Kenar Karoları",
  exportName: "BorderGlowTiles",
  type: "CSS",
  category: "Kart",
  description:
    "Kenarlarında çok renkli bir ışığın dolaştığı koyu, pahlı karolar. Işığın parıltısı karonun arkasına taşar, ortadaki kalp atar.",
  hint: "Bir karonun üzerine gel: ışık bulunduğu yerden hızlanır ve parlaklaşır.",
  Component: lazy(() =>
    import("../../components/cards/BorderGlowTiles").then((m) => ({ default: m.BorderGlowTiles })),
  ),
  props: [
    numberProp("glow", 1, [0, 1.5, 0.05], "Karoların arkasına taşan parıltının gücü."),
    colorProp("heartColor", "#ff2d55", "Atan ikonun rengi."),
    docProp(
      "items",
      "BorderGlowTile[]",
      "HTML, kalp, CSS",
      "Karolar: label, icon, beat (ikon kalp gibi atsın) ve href.",
    ),
    docProp(
      "colors",
      "string[]",
      "pembe, turuncu, yeşil, mavi, mor",
      "Dolaşan ışığın renkleri. Her karo bir sonraki renkten başlar.",
    ),
    docProp(
      "onSelect",
      "(item: BorderGlowTile, index: number) => void",
      "—",
      "Bir karoya basılınca çalışır.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

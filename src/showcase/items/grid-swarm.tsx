import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "grid-swarm",
  title: "Grid Swarm",
  original: "Izgara Sürüsü",
  exportName: "GridSwarm",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Boş karelerden oluşan ızgaranın içinden parlak kareler çıkar, imlecin çevresinde yuvarlak bir sürü olur. Ortadakiler büyük, kenardakiler küçük ve dönüktür; sürü imlecin peşinden süzülerek gelir.",
  hint: "İmleci hızlı ve yavaş gezdir, geride kalan karelerin yuvalarına dönüşünü izle. Tıklayınca sürü dağılıp yeniden toplanır.",
  Component: lazy(() =>
    import("../../components/canvas/GridSwarm").then((m) => ({ default: m.GridSwarm })),
  ),
  props: [
    colorProp("color", "#fff6c9", "Sürünün ortasındaki karelerin rengi."),
    colorProp("edgeColor", "#ffb800", "Sürünün kenarındaki ve geride kalan karelerin rengi."),
    colorProp("background", "#2b31d9", "Arka plan rengi. Boş kareler bu rengin açık tonudur."),
    numberProp(
      "cellSize",
      26,
      [14, 70, 1],
      "Orta boy bir kutuda ızgara karesinin boyutu (piksel). Kutunun boyutuna göre hafifçe ölçeklenir.",
    ),
    numberProp("radius", 165, [40, 400, 5], "Orta boy bir kutuda sürünün yarıçapı (piksel)."),
    interactiveDoc("Sürü imleci izler ve tıklayınca dağılır."),
  ],
};

export default item;

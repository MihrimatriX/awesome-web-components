import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "liquid-blast",
  title: "Liquid Blast",
  original: "Sıvı Patlaması",
  exportName: "LiquidBlast",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Parlak geçişli sıvı kabarcıklar şişer, damlalara patlar ve yeniden birleşir. Yapışkan görünüm, tuvalin üzerindeki SVG bulanıklık ve renk matrisi filtresinden gelir.",
  hint: "Bir kabarcığa ya da boşluğa tıkla veya dokun; patlama tam o noktada olur.",
  Component: lazy(() =>
    import("../../components/effects/LiquidBlast").then((m) => ({ default: m.LiquidBlast })),
  ),
  props: [
    docProp(
      "colors",
      "string[]",
      '["#ff7a5c", "#ff3f8e", "#3fb6ff"]',
      "Sıvının içinden geçen renk geçişi.",
    ),
    colorProp(
      "background",
      "#1d2735",
      "Sıvının arkasındaki zemin; CSS rengi veya geçişi olabilir.",
    ),
    numberProp("blobs", 6, [1, 14, 1], "Kabarcık sayısı."),
    numberProp("power", 1, [0, 3, 0.1], "Patlamanın damlaları ne kadar uzağa savuracağı."),
    numberProp(
      "autoBlast",
      2.4,
      [0, 10, 0.2],
      "Kendiliğinden olan patlamaların arasındaki süre (saniye); 0 kapatır.",
    ),
    interactiveDoc("Kabarcıklar imlece doğru eğilir, tıklama ve dokunma patlatır."),
  ],
  shared: ["speed", "quality", "paused"],
};

export default item;

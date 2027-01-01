import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "glow-dot-grid",
  title: "Glow Dot Grid",
  original: "Işıldayan Nokta Izgarası",
  exportName: "GlowDotGrid",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Sönük noktalardan oluşan bir ızgara, rastgele bir yerden başlayan dalgalarla büyüyüp ışıldar. Dalgalar sırayla halka, çapraz ve sarmal biçimini alır.",
  hint: "Herhangi bir yere tıkla ya da dokun: dalga oradan başlar. Noktalar imlecin altında da hafifçe kabarır.",
  Component: lazy(() =>
    import("../../components/canvas/GlowDotGrid").then((m) => ({ default: m.GlowDotGrid })),
  ),
  props: [
    colorProp(
      "color",
      "#8cff1a",
      "Yanan noktaların rengi. Sönük noktalar ve arka plan bu rengin koyu tonlarıdır.",
    ),
    numberProp(
      "gap",
      19,
      [12, 60, 1],
      "Orta boy bir kutuda noktalar arasındaki uzaklık (piksel). Kutunun boyutuna göre hafifçe ölçeklenir.",
    ),
    selectProp(
      "pattern",
      "cycle",
      ["cycle", "ripple", "diagonal", "spiral"],
      "Dalganın biçimi: sırayla hepsi, halka, çapraz ya da sarmal.",
    ),
    numberProp(
      "interval",
      2.8,
      [0, 10, 0.2],
      "Kendiliğinden başlayan dalgalar arasındaki süre (saniye, en az 0,5). 0 olursa yalnızca tıklayınca dalga başlar.",
    ),
    interactiveDoc("Tıklayınca dalga başlatır ve imlecin altındaki noktaları kabartır."),
  ],
};

export default item;

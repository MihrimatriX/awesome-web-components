import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "ribbon-text",
  title: "Ribbon Text",
  original: "Dalgalanan Şerit Yazı",
  exportName: "RibbonText",
  type: "Canvas",
  category: "Metin",
  description:
    "Renkli şeritlere yazılmış satırlar rüzgârdaki bir kumaş gibi dalgalanır: her harf sütunu kumaşla birlikte yükselir, eğilir, gölgelenip parlar.",
  hint: "İmleci kumaşın üzerinden hızla geçir ya da dokun: rüzgâr sertleşir, dokunduğun yerden bir dalga yayılır.",
  Component: lazy(() =>
    import("../../components/text/RibbonText").then((m) => ({ default: m.RibbonText })),
  ),
  props: [
    docProp(
      "lines",
      "string[]",
      '["SOFT AS SILK", …]',
      "Her biri bir şeride yazılan satırlar. Uzunlukları yakın olunca en iyi görünür.",
    ),
    docProp(
      "colors",
      "string[]",
      '["#f4573f", "#ffb02e", …]',
      "Yukarıdan aşağıya şerit renkleri; satır sayısı fazlaysa baştan tekrarlanır.",
    ),
    docProp(
      "textColor",
      "string",
      "—",
      "Bütün harflerin rengi. Verilmezse her şeritte en okunaklı olan açık ya da koyu renk seçilir.",
    ),
    colorProp("background", "#a9d8f0", "Gökyüzünün rengi."),
    numberProp("wind", 1, [0, 2, 0.1], "Rüzgârın gücü: kumaştaki dalgaların yüksekliği."),
  ],
  shared: ["speed", "quality", "paused"],
};

export default item;

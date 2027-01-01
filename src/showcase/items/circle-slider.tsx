import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "circle-slider",
  title: "Circle Slider",
  original: "Daire Geçişli Slider",
  exportName: "CircleSlider",
  type: "CSS",
  category: "Slider",
  description:
    "Sıradaki resim küçük bir mercekte bekler, çevresindeki halka dolunca daire olarak büyüyüp ekranı kaplar; yazılar bir maskenin arkasından çıkar. Yalnızca CSS ile çalışır: sayfada hiç JavaScript olmasa da oynar.",
  hint: "Kendi kendine oynar; paused ile dondurabilirsin.",
  Component: lazy(() =>
    import("../../components/sliders/CircleSlider").then((m) => ({ default: m.CircleSlider })),
  ),
  props: [
    docProp(
      "items",
      "ImageItem[]",
      "5 çizim manzara",
      "Resimler: src ve isteğe bağlı alt, title, text. Animasyon kareleri resim sayısından üretilir.",
    ),
    numberProp("interval", 5, [2, 15, 0.5], "Bir resimden sonrakine kadar geçen süre (saniye)."),
    numberProp(
      "startIndex",
      0,
      [0, 4, 1],
      "Gösterinin başladığı resim; duraklatılmış slider da bunu gösterir.",
    ),
    colorProp("accentColor", "#ffe2b0", "Merceğin çevresindeki halkanın ve noktaların rengi."),
    boolProp("pauseOnHover", false, "İmleç üzerindeyken gösteriyi bekletir."),
  ],
  shared: ["paused"],
};

export default item;

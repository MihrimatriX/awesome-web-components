import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "honeycomb-grid",
  title: "Honeycomb Grid",
  original: "Işıklı Petek",
  exportName: "HoneycombGrid",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Karanlık bir petek. İmlecin altındaki hücreler renk değiştirerek yanar, eğilip büyür ve ışığını komşularına aktararak yavaşça söner.",
  hint: "İmleci peteğin üzerinde gezdir; tıklayınca ışık halka halka yayılır. Dokunmadığında kendi kendine dolaşan bir ışık görürsün.",
  Component: lazy(() =>
    import("../../components/canvas/HoneycombGrid").then((m) => ({ default: m.HoneycombGrid })),
  ),
  props: [
    numberProp(
      "cellSize",
      34,
      [16, 90, 1],
      "Orta boy bir kutuda hücrenin yarıçapı (piksel). Kutunun boyutuna göre hafifçe ölçeklenir.",
    ),
    numberProp("hue", 185, [0, 360, 5], "Işığın başladığı renk tonu (derece)."),
    numberProp(
      "hueRange",
      150,
      [0, 360, 10],
      "Işığın başlangıç tonundan ne kadar uzaklaşıp döndüğü (derece). 0 tek renk, 360 bütün renkler.",
    ),
    numberProp(
      "spread",
      0.64,
      [0, 0.9, 0.02],
      "Hücrenin ışığının ne kadarını komşularına aktardığı. 0 olursa ışık yayılmaz.",
    ),
    colorProp(
      "background",
      "#12131d",
      "Sönük hücrelerin rengi. Koyu tonlarda ışık daha canlı görünür.",
    ),
    interactiveDoc("Hücreler imlece ve tıklamaya tepki verir."),
  ],
};

export default item;

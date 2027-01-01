import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "infinity-loop",
  title: "Infinity Loop",
  original: "Sonsuzluk Döngüsü",
  exportName: "InfinityLoop",
  type: "CSS",
  category: "Döngü",
  description:
    "Neon ışıklar, birbirine değen iki halkanın üzerinde sönen kuyruklarıyla hiç kesilmeden dönerek sonsuzluk işaretini çizer. Çizim ve hareket yalnızca CSS ve SVG ile yapılır.",
  hint: "Kuyruk uzunluğunu ve çizgi kalınlığını değiştirip ışıkların nasıl birbirini kovaladığını izle.",
  Component: lazy(() =>
    import("../../components/loops/InfinityLoop").then((m) => ({ default: m.InfinityLoop })),
  ),
  props: [
    docProp(
      "colors",
      "readonly string[]",
      '["#16f2ff", "#3dff7a", "#ff2bd6"]',
      "Her renk için bir ışık (1-6). Işıklar döngüye eşit aralıklarla dağılır.",
    ),
    numberProp(
      "tail",
      150,
      [20, 160, 1],
      "Işık kuyruğunun halka üzerindeki uzunluğu (derece). Işık sayısı arttıkça kısalır.",
    ),
    numberProp("thickness", 1, [0.4, 2, 0.1], "Işık çizgisinin kalınlığı; 1 normaldir."),
    boolProp("track", true, "Işıkların içinden geçtiği koyu cam boruyu gösterir."),
    docProp(
      "background",
      "string",
      "koyu gradyan",
      "Kutunun arka planı; her CSS background değeri kullanılabilir.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

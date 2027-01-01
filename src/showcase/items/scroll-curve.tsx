import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "scroll-curve",
  title: "Scroll Curve",
  original: "Kumaş Kenarlı Bölümler",
  exportName: "ScrollCurve",
  type: "SVG",
  category: "Kaydırma",
  description:
    "Renkli bölümlerin alt kenarı kumaş gibi derin bir kavisle sarkar. Kaydırma hızlandıkça gerilir, durunca yaylanır, kutunun üstüne varırken düzleşir; başlığın harfleri de kumaşla birlikte eğilir.",
  hint: "Kutunun içinde hızlı kaydırıp bir anda dur, sonra yukarı doğru çek.",
  Component: lazy(() =>
    import("../../components/scroll/ScrollCurve").then((m) => ({ default: m.ScrollCurve })),
  ),
  props: [
    docProp(
      "sections",
      "ScrollCurveSection[]",
      "4 bölüm",
      "Yukarıdan aşağıya bölümler: title, color ve isteğe bağlı text, textColor.",
    ),
    numberProp(
      "depth",
      0.2,
      [0, 0.3, 0.01],
      "Kenarın ne kadar sarktığı, kutu yüksekliğinin oranı olarak.",
    ),
    numberProp("bounce", 0.7, [0, 1, 0.05], "Durunca kumaşın ne kadar salındığı; 0 hiç salınmaz."),
    docProp(
      "progress",
      "number",
      "—",
      "Konumu (0-1) dışarıdan, örneğin sayfanın kaydırmasından vermek için. Kutu artık kendi içinde kaymaz.",
    ),
    docProp(
      "onProgressChange",
      "(progress: number) => void",
      "—",
      "Kutu kaydıkça konumla (0-1) çağrılır.",
    ),
    boolProp("autoPlay", true, "Kullanıcı dokunana kadar kendi kendine gidip gelir."),
  ],
  shared: ["paused"],
};

export default item;

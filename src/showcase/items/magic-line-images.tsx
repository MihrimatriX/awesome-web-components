import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "magic-line-images",
  title: "Magic Line Images",
  original: "Sihirli Çizgi Resimleri",
  exportName: "MagicLineImages",
  type: "CSS",
  category: "Görsel",
  description:
    "Resimler mürekkeple çizilmiş gibi durur; üzerlerinden geçen parlak çizgi, arkasında gerçek renklerini bırakır. Çizimi tarayıcı senin resminden üretir, ayrıca bir görsel hazırlaman gerekmez.",
  hint: "İmleçle bir resme soldan ya da sağdan gir: çizgi girdiğin yandan başlar, çıktığın yana doğru geri çekilir. Dokunarak ya da Tab tuşuyla da deneyebilirsin.",
  Component: lazy(() =>
    import("../../components/images/MagicLineImages").then((m) => ({ default: m.MagicLineImages })),
  ),
  props: [
    docProp(
      "images",
      "MagicLineImage[]",
      "3 örnek resim",
      "Resimler: src, alt, title, text ve href. Başka siteden gelen, CORS izni olmayan resimler de çalışır.",
    ),
    colorProp("lineColor", "#ff2f5b", "Parlayan çizginin ve odak çerçevesinin rengi."),
    colorProp("ink", "#16151c", "Çizimin mürekkep rengi."),
    colorProp("paper", "#fbf8f1", "Çizimin arkasındaki kâğıdın rengi; fon da bundan türetilir."),
    numberProp(
      "hatch",
      1,
      [0.6, 2, 0.1],
      "Gölge taramalarının sıklığı: 1'in altı daha ince, üstü daha kaba bir çizim verir.",
    ),
    numberProp("duration", 1.1, [0.2, 4, 0.1], "Çizginin bir resmi kaç saniyede geçeceği."),
    boolProp("autoPlay", true, "Ziyaretçi devralana kadar resimleri sırayla renklendirir."),
    docProp(
      "onSelect",
      "(image, index) => void",
      "—",
      "Bir resme tıklanınca, dokununca ya da klavyeyle basılınca çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "scroll-flyover",
  title: "Scroll Flyover",
  original: "Kaydırarak Uçuş",
  exportName: "ScrollFlyover",
  type: "DOM",
  category: "Kaydırma",
  description:
    "Kaydırdıkça küçük bir uçak, çizilmiş bir kıyı boyunca uçar: bulutlar farklı hızlarda geçer, gölgesi yükseklikle uzaklaşır, kanatlar hıza göre yatar. Geri kaydırınca uçak dönüp aynı yoldan geri gelir.",
  hint: "Kutunun içinde kaydır, hızını değiştir ya da sağdaki duraklara tıkla.",
  Component: lazy(() =>
    import("../../components/scroll/ScrollFlyover").then((m) => ({ default: m.ScrollFlyover })),
  ),
  props: [
    docProp(
      "legs",
      "ScrollFlyoverLeg[]",
      "4 durak",
      "Yol boyunca sırayla görünen yazılar: title ve isteğe bağlı text, altitude (metre).",
    ),
    colorProp("accentColor", "#ff5a36", "Uçaktaki şeritlerin ve ilerleme çubuğunun rengi."),
    numberProp("banking", 1, [0, 2, 0.1], "Uçağın dönüşlerde ne kadar yattığı; 0 düz uçar."),
    boolProp("clouds", true, "Bulutları gösterir."),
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

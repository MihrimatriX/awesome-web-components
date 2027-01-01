import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "scroll-progress-ring",
  title: "Scroll Progress Ring",
  original: "Okuma Halkası",
  exportName: "ScrollProgressRing",
  type: "DOM",
  category: "Kaydırma",
  description:
    "Yazıyı okudukça yandaki halka dolar, yüzde sayacı döner ve arkadaki ağaç kesitine yeni yıl halkaları eklenir. Yazı bitince halka, başa götüren bir ok düğmesine dönüşür. İnce çubuk biçimi de var.",
  hint: "Yazıyı kaydır, sona gelince oka bas.",
  Component: lazy(() =>
    import("../../components/scroll/ScrollProgressRing").then((m) => ({
      default: m.ScrollProgressRing,
    })),
  ),
  props: [
    docProp(
      "children",
      "ReactNode",
      "kısa bir yazı",
      "Kayan yazı. İçindeki her h3 başlığı halkada bir çentik olur.",
    ),
    selectProp(
      "variant",
      "ring",
      ["ring", "bar"],
      "Yazının yanında halka ya da üst kenarda çubuk.",
    ),
    colorProp("color", "#d8431a", "İlerlemenin ve düğmenin rengi."),
    colorProp("pageColor", "#f5eee0", "Sayfanın rengi; yazı buna göre koyu ya da açık olur."),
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
      "Kutu kaydıkça konumla (0-1) çağrılır; progress dışarıdan verilirken düğmeye basılınca 0 ile çağrılır.",
    ),
    boolProp("autoPlay", true, "Kullanıcı dokunana kadar yazıyı kendi kendine okur gibi kaydırır."),
  ],
  shared: ["paused"],
};

export default item;

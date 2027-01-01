import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "scroll-shatter-image",
  title: "Scroll Shatter Image",
  original: "Kaydırınca Dağılan Resim",
  exportName: "ScrollShatterImage",
  type: "DOM + Canvas",
  category: "Kaydırma",
  description:
    "Kaydırdıkça resim küçük karelere ayrılır; kareler dönerek savrulup düşer ve sıradaki resim ortaya çıkar. Yukarı kaydırınca aynı kareler geri toplanıp resmi yeniden kurar.",
  hint: "Kutunun içinde yavaşça aşağı ve yukarı kaydır.",
  Component: lazy(() =>
    import("../../components/scroll/ScrollShatterImage").then((m) => ({
      default: m.ScrollShatterImage,
    })),
  ),
  props: [
    docProp(
      "images",
      "ImageItem[]",
      "4 çizim manzara",
      "Sırayla görünen resimler: src ve isteğe bağlı alt, title.",
    ),
    textProp(
      "headline",
      "SCROLL DOWN",
      "Biri dolu, diğerleri yalnız çizgi olarak üst üste dizilen kısa yazı.",
    ),
    numberProp("columns", 20, [6, 40, 1], "Resmin enine kaç kareye bölündüğü."),
    numberProp("scatter", 1, [0, 2, 0.1], "Karelerin ne kadar savrulup döndüğü; 0 dümdüz düşürür."),
    colorProp("accentColor", "#c8ff3e", "Yazının ve ilerleme çizgilerinin rengi."),
    colorProp("background", "#11131a", "Resmin arkasındaki renk."),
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

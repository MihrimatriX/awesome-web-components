import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "scroll-slider",
  title: "Scroll Slider",
  original: "Kaydırmalı Slider",
  exportName: "ScrollSlider",
  type: "DOM",
  category: "Kaydırma",
  description:
    "Kutunun içinde kaydırdıkça büyük yuvarlak resimler bir eğri boyunca ilerler, ortadan geçerken büyür; başlık da sayaç gibi döner. Uçlara gelince sayfa kaldığı yerden kaymaya devam eder.",
  hint: "Kutunun içinde kaydır, yandaki çubuğu ya da ok tuşlarını kullan.",
  Component: lazy(() =>
    import("../../components/sliders/ScrollSlider").then((m) => ({ default: m.ScrollSlider })),
  ),
  props: [
    docProp(
      "items",
      "ScrollSliderItem[]",
      "6 çizim manzara",
      "Resimler: src ve isteğe bağlı alt, title, text, color (arkadaki ışık).",
    ),
    docProp(
      "index",
      "number",
      "—",
      "Slaytı dışarıdan yönetmek için; onIndexChange ile kullanılır.",
    ),
    docProp("defaultIndex", "number", "0", "Bileşen kendi durumunu tutarken ilk slayt."),
    docProp(
      "onIndexChange",
      "(index: number) => void",
      "—",
      "Ortaya gelen slayt değişince çağrılır.",
    ),
    colorProp(
      "accentColor",
      "#2dfc7a",
      "İlerleme çubuğunun ve resmin çevresindeki halkanın rengi.",
    ),
    boolProp("autoPlay", true, "Kullanıcı dokunana kadar kendi kendine ilerler."),
  ],
  shared: ["paused"],
};

export default item;

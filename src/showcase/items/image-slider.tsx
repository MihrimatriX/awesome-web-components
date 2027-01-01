import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "image-slider",
  title: "Image Slider",
  original: "Duyarlı Resim Slider'ı",
  exportName: "ImageSlider",
  type: "DOM",
  category: "Slider",
  description:
    "Sıradaki resim, şeritteki küçük kartından büyüyerek bütün kutuyu kaplar; geri gidince aynı karta küçülür. Başlık ve metin satır satır gelir, dar kutularda yerleşim baştan kurulur.",
  hint: "Küçük resimlere tıkla, sağa sola sürükle ya da ok tuşlarını kullan. İmleç üstündeyken otomatik geçiş bekler.",
  Component: lazy(() =>
    import("../../components/sliders/ImageSlider").then((m) => ({ default: m.ImageSlider })),
  ),
  props: [
    docProp(
      "items",
      "ImageSliderItem[]",
      "6 çizim manzara",
      "Resimler: src ve isteğe bağlı alt, title, text, thumbnail, href, linkText.",
    ),
    docProp("index", "number", "—", "Resmi dışarıdan yönetmek için; onIndexChange ile kullanılır."),
    docProp("defaultIndex", "number", "0", "Bileşen kendi durumunu tutarken ilk resim."),
    docProp("onIndexChange", "(index: number) => void", "—", "Yeni bir resim açılırken çağrılır."),
    boolProp(
      "autoPlay",
      true,
      "Resimler kendiliğinden ilerler; imleç ya da odak içerideyken bekler.",
    ),
    numberProp("interval", 6, [2, 15, 0.5], "Her resmin ekranda kaldığı süre (saniye)."),
    colorProp("accentColor", "#ffc46b", "Sayacın, ilerleme halkasının ve odak çizgisinin rengi."),
  ],
  shared: ["paused"],
};

export default item;

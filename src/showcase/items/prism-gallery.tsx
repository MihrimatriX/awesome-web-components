import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "prism-gallery",
  title: "Prism Gallery",
  original: "Prizma Galeri",
  exportName: "PrismGallery",
  type: "DOM",
  category: "Slider",
  description:
    "Her yüzünde bir resim olan kapalı bir prizma, parlak zeminin üzerinde kendi ekseninde döner. Kaç resim verirsen o kadar yüzü olur; savrulunca süzülerek en yakın yüze oturur, zemindeki ışık öndeki resmin rengini alır.",
  hint: "Sağa sola sürükle ya da hızla savur, yandaki bir yüze tıkla. Ok düğmeleri ve ok tuşları da çalışır.",
  Component: lazy(() =>
    import("../../components/sliders/PrismGallery").then((m) => ({ default: m.PrismGallery })),
  ),
  props: [
    docProp(
      "items",
      "PrismGalleryItem[]",
      "8 çizim manzara",
      "Yüzlerdeki resimler: src ve isteğe bağlı alt, title, text, color (zemindeki ve prizmanın içindeki ışık).",
    ),
    docProp(
      "index",
      "number",
      "—",
      "Öndeki resmi dışarıdan yönetmek için; onIndexChange ile kullanılır.",
    ),
    docProp("defaultIndex", "number", "0", "Bileşen kendi durumunu tutarken öndeki ilk resim."),
    docProp(
      "onIndexChange",
      "(index: number) => void",
      "—",
      "Yeni bir resim öne gelirken çağrılır.",
    ),
    boolProp(
      "autoPlay",
      true,
      "Kullanıcı dokunana kadar yavaşça döner; imleç üstüne gelince en yakın yüzü öne alıp bekler.",
    ),
    numberProp("pitch", 11, [0, 25, 1], "Prizmaya ne kadar yukarıdan bakıldığı (derece)."),
    boolProp("reflection", true, "Prizmanın zemindeki yansıması."),
    colorProp("frameColor", "#f4f0ea", "Çerçevelerin ve üst kenarın rengi."),
  ],
  shared: ["paused"],
};

export default item;

import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "carousel-3d",
  title: "3D Carousel",
  original: "3B Sonsuz Slider",
  exportName: "Carousel3D",
  type: "DOM",
  category: "Slider",
  description:
    "Resim kartları perspektifte sonsuz bir halka gibi döner: ortadaki dik ve büyük, yanlardakiler dönük ve geride. Hızla bırakınca savrulur, en yakın karta yumuşakça oturur; kartların yansıması zemine düşer.",
  hint: "Sağa sola sürükle ya da savur, yandaki bir karta tıkla, ok düğmelerini kullan.",
  Component: lazy(() =>
    import("../../components/sliders/Carousel3D").then((m) => ({ default: m.Carousel3D })),
  ),
  props: [
    docProp(
      "items",
      "Carousel3DItem[]",
      "8 çizim manzara",
      "Resimler: src ve isteğe bağlı alt, title, color (arkadaki ışık), href (öndeki kartın bağlantısı).",
    ),
    docProp(
      "index",
      "number",
      "—",
      "Öndeki kartı dışarıdan yönetmek için; onIndexChange ile kullanılır.",
    ),
    docProp("defaultIndex", "number", "0", "Bileşen kendi durumunu tutarken öndeki ilk kart."),
    docProp(
      "onIndexChange",
      "(index: number) => void",
      "—",
      "Yeni bir kart öne gelirken çağrılır.",
    ),
    boolProp(
      "autoPlay",
      true,
      "Kullanıcı dokunana kadar kendi kendine döner; imleç üstündeyken bekler.",
    ),
    numberProp(
      "tilt",
      48,
      [-75, 75, 1],
      "Yandaki kartların dönüş açısı (derece). Eksi değerler dışa çevirir.",
    ),
    boolProp("reflection", true, "Kartların zemindeki yansıması."),
  ],
  shared: ["paused"],
};

export default item;

import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "image-orbit",
  title: "Image Orbit",
  original: "Yörüngedeki Resimler",
  exportName: "ImageOrbit",
  type: "DOM",
  category: "Görsel",
  description:
    "Yuvarlak resimler dik durarak bir yörüngede döner, öne gelen resmin adı ortada yazar. Yörünge geniş kutularda elipse açılır, böylece boş yer kalmaz.",
  hint: "İmleci bir resmin üzerine getir: halka durur, resim büyür ve adı ortaya gelir. Tıklayınca ya da ok tuşlarıyla resim en öne gelir.",
  Component: lazy(() =>
    import("../../components/images/ImageOrbit").then((m) => ({ default: m.ImageOrbit })),
  ),
  props: [
    docProp(
      "items",
      "ImageOrbitItem[]",
      "8 çizim manzara",
      "Resimler: src ve isteğe bağlı alt, title, text, color (başlığın arkasındaki ışık).",
    ),
    docProp("defaultIndex", "number", "0", "Başlangıçta önde duran resim."),
    numberProp(
      "stretch",
      3,
      [1, 4, 0.1],
      "Yörüngenin kutuyu doldurmak için ne kadar uzayabileceği. 1 her zaman tam daire çizer.",
    ),
    numberProp(
      "depth",
      0.42,
      [0, 0.8, 0.02],
      "Uzaktaki resimlerin ne kadar küçüleceği. 0 olunca hepsi aynı boyda kalır.",
    ),
    colorProp("background", "#f6efe3", "Arka plan rengi."),
    colorProp("inkColor", "#2a211b", "Başlığın, yazının ve yörünge çizgisinin rengi."),
    docProp(
      "onSelect",
      "(item: ImageOrbitItem, index: number) => void",
      "—",
      "Bir resim tıklama, dokunma ya da tuşla öne getirildiğinde çağrılır.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

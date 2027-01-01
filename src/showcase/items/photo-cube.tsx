import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "photo-cube",
  title: "Photo Cube",
  original: "Kutuya Dönüşen Fotoğraf",
  exportName: "PhotoCube",
  type: "CSS",
  category: "Görsel",
  description:
    "Düz duran fotoğrafın kenarları aşağı katlanır ve resim, kâğıt bir kutunun kapağı olur. Yan yüzlerde resmin kendi kenarları devam eder; kapak kısa bir zıplayıştan sonra kutunun üzerine oturur.",
  hint: "Bir fotoğrafın üzerine gel, dokun ya da Tab ile seç. İmleci gezdirdikçe kutu hafifçe döner.",
  Component: lazy(() =>
    import("../../components/images/PhotoCube").then((m) => ({ default: m.PhotoCube })),
  ),
  props: [
    docProp(
      "images",
      "PhotoCubeImage[]",
      "3 hazır manzara",
      "Resimler: src, alt, title, text ve color (kutunun kâğıt rengi).",
    ),
    colorProp("boxColor", "#fff4e2", "Kapağın altındaki kâğıt kutunun rengi."),
    numberProp(
      "depth",
      0.46,
      [0.2, 0.7, 0.02],
      "Kutunun yüksekliği; düz resmin genişliğine oranı.",
    ),
    colorProp("backdrop", "#f4bd4a", "Fotoğrafların durduğu zeminin rengi."),
    boolProp("autoPlay", true, "Ziyaretçi dokunana kadar fotoğrafları sırayla katlar."),
    docProp(
      "onSelect",
      "(image, index) => void",
      "—",
      "Katlanmış kutuya tıklanınca ya da Enter'a basılınca çağrılır. Dokunmatik ekranda ilk dokunuş yalnızca katlar.",
    ),
  ],
  shared: ["paused"],
};

export default item;

import { lazy } from "react";
import { colorProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "layered-text-3d",
  title: "Layered Text 3D",
  original: "Katmanlı 3D Yazı",
  exportName: "LayeredText3D",
  type: "CSS",
  category: "Metin",
  description:
    "Her harfi üst üste dizilmiş ince katmanlardan oluşan, gerçek derinliği ve gölgeli yanları olan bir yazı. Katmanların arasından geçen dalga harfleri sırayla büküp yeniden toplar.",
  hint: "İmleci gezdir: yazı o yöne döner, imlecin altındaki harfin katmanları açılır. Dokunmatik ekranda harflere dokun.",
  Component: lazy(() =>
    import("../../components/text/LayeredText3D").then((m) => ({ default: m.LayeredText3D })),
  ),
  props: [
    textProp("text", "STACK", "Katmanlardan kurulan yazı."),
    colorProp("color", "#fff8ea", "Harflerin ön yüzünün rengi."),
    colorProp("depthColor", "#ff3f5e", "Yan yüzlerin rengi; arkaya doğru koyulaşır."),
    colorProp("background", "#ffc64f", "Arkadaki duvarın rengi."),
    numberProp(
      "layers",
      16,
      [4, 28, 1],
      "Harf başına katman sayısı. Uzun yazılarda hız için kendiliğinden azalır.",
    ),
    numberProp("depth", 0.5, [0.1, 1.2, 0.05], "Harflerin kalınlığı (harf boyuna oranla)."),
    numberProp("ripple", 1, [0, 2, 0.1], "Dalganın katmanları ne kadar büktüğü; 0 kapatır."),
  ],
  shared: ["speed", "paused"],
};

export default item;

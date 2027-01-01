import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "magic-dots",
  title: "Magic Dots",
  original: "Sihirli Noktalar",
  exportName: "MagicDots",
  type: "Canvas",
  category: "İmleç",
  description:
    "Parlayan renkli noktalardan oluşan halkalı bir küre imlecin çevresinde döner ve gittiği yöne doğru yuvarlanır. Hızlanınca kuyruklu yıldız gibi uzar; basılı tutunca ortada toplanır, bırakınca patlar.",
  hint: "İmleci hızlıca savur. Basılı tut, noktalar toplansın; bırak, patlasın.",
  Component: lazy(() =>
    import("../../components/cursor/MagicDots").then((m) => ({ default: m.MagicDots })),
  ),
  props: [
    docProp(
      "colors",
      "string[]",
      '["#b8ff4a", "#2fe3ff", …]',
      "Noktaların renkleri; eşit oranda karıştırılır.",
    ),
    numberProp("dots", 460, [40, 1000, 20], "Nokta sayısı. Küçük kutularda kendiliğinden azalır."),
    numberProp("size", 1, [0.4, 2, 0.05], "Kürenin boyutu."),
    numberProp("dotSize", 1, [0.4, 3, 0.1], "Tek bir noktanın boyutu."),
    numberProp(
      "stretch",
      1,
      [0, 3, 0.1],
      "Hızlı harekette kürenin ne kadar uzadığı. 0'da biçimini korur.",
    ),
    colorProp("background", "#170d33", "Arka plan rengi."),
    interactiveDoc("İmleci ve dokunuşu izler. Kapalıyken küre kendi başına gezinir."),
  ],
};

export default item;

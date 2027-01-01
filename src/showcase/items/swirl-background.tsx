import { lazy } from "react";
import { docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "swirl-background",
  title: "Swirl Background",
  original: "Şeker Girdabı",
  exportName: "SwirlBackground",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Kıvrılan parlak ışınlardan oluşan, ağır ağır dönen bir şeker girdabı. Ortası içeri çöker ve bütün yüzey imlece doğru eğilir.",
  hint: "İmleci kenarlara götür: girdap o yana yatar. Tıklayınca ışınlar bir yay gibi sıkışıp geri açılır.",
  Component: lazy(() =>
    import("../../components/effects/SwirlBackground").then((m) => ({
      default: m.SwirlBackground,
    })),
  ),
  props: [
    docProp(
      "colors",
      "readonly string[]",
      '["#ff3d6e", "#fff3e2", "#ff9f1c", "#fff3e2"]',
      "Işınların renkleri, sırayla kullanılır (2-8).",
    ),
    numberProp(
      "rays",
      24,
      [4, 48, 1],
      "Işın sayısı. Renkler eşit tekrarlansın diye en yakın uygun sayıya yuvarlanır.",
    ),
    numberProp(
      "twist",
      0.65,
      [-2, 2, 0.05],
      "Işınların merkezden kenara kaç tur kıvrıldığı. Eksi değer ters yöne kıvırır.",
    ),
    numberProp(
      "depth",
      0.7,
      [-1, 1, 0.1],
      "Artı değer ortayı huni gibi içeri çökertir, 0 düz bırakır, eksi değer kubbe gibi dışarı iter.",
    ),
    numberProp("tilt", 24, [0, 35, 1], "Yüzeyin imlece doğru en büyük eğimi (derece)."),
    interactiveDoc("Yüzey imlece doğru eğilir, tıklayınca ışınlar sıkışıp açılır."),
  ],
};

export default item;

import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "star-trail",
  title: "Star Trail",
  original: "Yıldız İzi",
  exportName: "StarTrail",
  type: "Canvas",
  category: "İmleç",
  description:
    "İmleç geçtiği yerde dönen yıldızlardan bir sağanak bırakır: yıldızlar bir anda belirir, taklalar atarak düşer ve sönerek kaybolur. Kalp, kıvılcım, çiçek veya karışık şekiller de seçilebilir.",
  hint: "İmleci hızlıca gezdir, patlama için tıkla.",
  Component: lazy(() =>
    import("../../components/cursor/StarTrail").then((m) => ({ default: m.StarTrail })),
  ),
  props: [
    selectProp(
      "shape",
      "star",
      ["star", "heart", "spark", "flower", "mix"],
      "Saçılan parçaların şekli.",
    ),
    {
      ...colorProp(
        "color",
        "#22e06b",
        "Parçaların rengi. Dizi verilirse renkler karışık kullanılır.",
      ),
      type: "string | string[]",
    },
    numberProp("size", 1, [0.4, 2.5, 0.1], "Parça boyutu çarpanı."),
    numberProp("amount", 1, [0.2, 3, 0.1], "Bırakılan parça sayısı çarpanı."),
    numberProp(
      "gravity",
      1,
      [-1, 3, 0.1],
      "Parçaların düşme hızı. 0'da havada asılı kalırlar, eksi değerlerde yukarı süzülürler.",
    ),
    colorProp("background", "#06090a", "Arka plan rengi."),
    interactiveDoc("İmleci ve dokunuşu izler. Kapalıyken iz kendi başına dolaşır."),
  ],
};

export default item;

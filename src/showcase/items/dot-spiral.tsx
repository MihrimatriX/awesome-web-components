import { lazy } from "react";
import { colorProp, numberProp, range, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "dot-spiral",
  title: "Dot Spiral",
  original: "Nokta Sarmalı",
  exportName: "DotSpiral",
  type: "Canvas",
  category: "Döngü",
  description:
    "Parlayan noktalar sırayla içeri ve dışarı nefes alarak dönen bir galaksi oluşturur. Galaksi, çiçek ve kuyruklu yıldız olmak üzere üç görünümü vardır.",
  hint: "Görünümü değiştir, ardından kol sayısı ve nefes miktarıyla oyna.",
  Component: lazy(() =>
    import("../../components/loops/DotSpiral").then((m) => ({ default: m.DotSpiral })),
  ),
  props: [
    selectProp(
      "variant",
      "galaxy",
      ["galaxy", "bloom", "comet"],
      "Görünüm: kıvrılan kollar, açılıp kapanan çiçek veya ayrı yörüngelerde dönen kuyruklu yıldızlar.",
    ),
    colorProp("color", "#35ffe2", "Merkeze yakın noktaların rengi."),
    colorProp("accentColor", "#1aa7ff", "Dışarı doğru geçilen renk."),
    {
      name: "arms",
      type: "number",
      defaultLabel: "8 / 6 / 5",
      description:
        "Kol, taç yaprağı veya kuyruklu yıldız sayısı (3-10). Verilmezse görünüme uygun değer kullanılır.",
      control: range(3, 10, 1),
    },
    numberProp("breath", 0.5, [0, 1, 0.05], "Noktaların her nefeste ne kadar içeri girip çıktığı."),
    colorProp("background", "#020d12", "Arka plan rengi."),
  ],
};

export default item;

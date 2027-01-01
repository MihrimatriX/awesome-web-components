import { lazy } from "react";
import { colorProp, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "paper-spinner",
  title: "Paper Spinner",
  original: "Kâğıt Yükleyici",
  exportName: "PaperSpinner",
  type: "Canvas",
  category: "Yükleyici",
  description:
    "Beyaz kâğıt yapraklar bir eksenin çevresinde fener gibi açılır, döner ve kitap gibi kapanır. Yapraklar havada bükülür; ışık, kıvrımlar ve yerdeki gölge her karede hesaplanır.",
  hint: "Yaprak biçimini ve sayısını değiştir; bükülmeyi 0 yaparsan kâğıtlar dümdüz kalır.",
  Component: lazy(() =>
    import("../../components/loaders/PaperSpinner").then((m) => ({ default: m.PaperSpinner })),
  ),
  props: [
    numberProp("leaves", 16, [4, 28, 1], "Kâğıt yaprak sayısı."),
    selectProp(
      "shape",
      "page",
      ["page", "round", "petal"],
      "Yaprağın biçimi: köşeleri yuvarlak sayfa, yarım daire veya taç yaprağı.",
    ),
    numberProp("curl", 1, [0, 2, 0.1], "Yaprakların havada ne kadar büküldüğü."),
    colorProp("color", "#ffffff", "Kâğıdın rengi."),
    colorProp("background", "#7fa896", "Arka planın rengi; gölgeler de bu rengi alır."),
  ],
  shared: ["speed", "quality", "paused"],
};

export default item;

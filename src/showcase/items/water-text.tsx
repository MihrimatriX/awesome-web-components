import { lazy } from "react";
import {
  boolProp,
  colorProp,
  interactiveDoc,
  numberProp,
  type ShowcaseItem,
  textProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "water-text",
  title: "Water Text",
  original: "Su Dolu Yazı",
  exportName: "WaterText",
  type: "Canvas",
  category: "Metin",
  description:
    "Kalın kâğıttan kesilmiş dev harflerin arkasında su dalgalanır. Seviye yavaşça yükselip alçalır, kabarcıklar çıkar, ara sıra bir damla düşüp yüzeyde halkalar bırakır.",
  hint: "İmleci su yüzeyinden geçir, dalgalansın; tıklayınca su çalkalanır. level ayarıyla harfleri doldurup boşalt.",
  Component: lazy(() =>
    import("../../components/text/WaterText").then((m) => ({ default: m.WaterText })),
  ),
  props: [
    textProp("text", "DEEP BLUE", "Kâğıttan kesilen yazı. Kısa ve kalın kelimeler en iyi görünür."),
    numberProp(
      "level",
      0.6,
      [0, 1, 0.05],
      "Harflerin ne kadar dolu olduğu. 0 boş, 1 ağzına kadar dolu; yeni değere su akarak geçer.",
    ),
    numberProp("waves", 1, [0, 3, 0.1], "Dalgaların yüksekliği."),
    colorProp("color", "#0a8fe8", "Suyun rengi."),
    colorProp("background", "#e9eff0", "Kâğıdın rengi."),
    boolProp("bubbles", true, "Suyun içinde yükselen hava kabarcıkları."),
    interactiveDoc("İmleç ve dokunma suyu dalgalandırır."),
  ],
};

export default item;

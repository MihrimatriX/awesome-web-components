import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "ribbon-trail",
  title: "Ribbon Trail",
  original: "Şerit İzi",
  exportName: "RibbonTrail",
  type: "Canvas",
  category: "İmleç",
  description:
    "İnce bir ızgaranın her sütununda duran renkli çizgi, imlecin yüksekliğini kendi gecikmesiyle yakalar; ortaya imlecin iki yanına yayılan, dalgalanan bir şerit çıkar. Çizgiler hızlandıkça parlar, geçtikleri kareleri aydınlatır ve arkalarında soluk izler bırakır.",
  hint: "İmleci yukarı aşağı gezdir; dalga imlecin bulunduğu sütundan yanlara doğru yayılır.",
  Component: lazy(() =>
    import("../../components/cursor/RibbonTrail").then((m) => ({ default: m.RibbonTrail })),
  ),
  props: [
    docProp(
      "colors",
      "string[]",
      '["#22d3ee", "#818cf8", "#e879f9", "#fb7185", "#fbbf24", "#34d399"]',
      "Şerit boyunca soldan sağa uzanan renk geçişi.",
    ),
    numberProp(
      "cellSize",
      24,
      [12, 64, 2],
      "Izgara karesinin kenarı (px); sütun sayısını belirler.",
    ),
    numberProp("thickness", 4, [1, 14, 1], "Çizgilerin kalınlığı (px)."),
    numberProp(
      "stagger",
      30,
      [0, 80, 2],
      "İmleçten uzaklaşan her sütunun ne kadar geç kaldığı (milisaniye).",
    ),
    numberProp("glow", 1, [0, 2, 0.1], "Işıma gücü. 0'da çizgiler düz renktir."),
    colorProp("background", "#0b0c11", "Izgaranın arkasındaki renk."),
    interactiveDoc("İmleci ve dokunuşu izler. Kapalıyken şerit kendi başına dalgalanır."),
  ],
};

export default item;

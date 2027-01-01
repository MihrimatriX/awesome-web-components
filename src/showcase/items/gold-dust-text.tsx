import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "gold-dust-text",
  title: "Gold Dust Text",
  original: "Altın Tozu Yazı",
  exportName: "GoldDustText",
  type: "Canvas",
  category: "Metin",
  description:
    "Uçan bir kıvılcım savurduğu altın tozuyla harfleri yazar; toz döne döne yerine oturup parlak metale dönüşür. Birkaç saniye ışıldadıktan sonra rüzgârla dağılır ve sıradaki sözler gelir.",
  hint: "İmleci gezdirerek sen de toz serp. Tamamlanan yazıya tıklarsan hemen dağılır.",
  Component: lazy(() =>
    import("../../components/text/GoldDustText").then((m) => ({ default: m.GoldDustText })),
  ),
  props: [
    docProp(
      "words",
      "string[]",
      '["GOLDEN HOUR", "STAY BRIGHT", "PURE MAGIC"]',
      "Sırayla yazılan kelimeler ya da kısa sözler. Uzun olanlar satırlara bölünür.",
    ),
    colorProp("color", "#f5b52e", "Metalin ve tozunun rengi."),
    colorProp("background", "#1c0716", "Arkadaki gecenin rengi."),
    numberProp("hold", 2.6, [0.5, 8, 0.1], "Tamamlanan yazının ekranda kaldığı süre (saniye)."),
    numberProp("dust", 2600, [300, 5000, 100], "Harfleri kuran en fazla toz tanesi sayısı."),
    interactiveDoc("İmleç toz serper, tıklama yazıyı dağıtır."),
  ],
};

export default item;

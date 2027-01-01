import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "round-out-cards",
  title: "Round Out Cards",
  original: "Dışa Kıvrılan Kartlar",
  exportName: "RoundOutCards",
  type: "CSS",
  category: "Kart",
  description:
    "Renkli üst bölümü dışa kıvrılan bir köşeyle beyaz karta akan hizmet kartları. Üzerine gelindiğinde renk aynı kıvrımla aşağı dökülür, kartı kaplar ve yazılar beyaza döner; dar ve uzun kutularda kartlar yan yatar.",
  hint: "Kartların üzerinde gezin veya Tab tuşuyla ilerle.",
  Component: lazy(() =>
    import("../../components/cards/RoundOutCards").then((m) => ({ default: m.RoundOutCards })),
  ),
  props: [
    docProp(
      "items",
      "RoundOutCardItem[]",
      "3 kart",
      "Kartlar (1-4 adet): { title, text, icon, color, href }.",
    ),
    colorProp("cardColor", "#ffffff", "Kartın renkli bölüm altındaki rengi."),
    colorProp("textColor", "#1f2540", "Yazıların renk dökülmeden önceki rengi."),
    textProp(
      "background",
      "linear-gradient(160deg, #f6f7fc, #dfe3f1)",
      'Kartların arkasındaki CSS zemini. "transparent" da olabilir.',
    ),
    boolProp("autoPlay", true, "Biri üzerine gelene kadar rengi kartlara sırayla döker."),
    docProp(
      "onSelect",
      "(item: RoundOutCardItem, index: number) => void",
      "—",
      "Bir karta tıklanınca veya kart klavyeyle açılınca çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

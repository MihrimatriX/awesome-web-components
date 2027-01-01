import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "sci-fi-cards",
  title: "Sci-Fi Cards",
  original: "Bilim Kurgu Kartları",
  exportName: "SciFiCards",
  type: "SVG",
  category: "Kart",
  description:
    "Köşeleri kesik, neon çerçeveli karanlık paneller. Üzerine gelince çerçevenin parçaları birleşir, tarama çizgisi panelden geçer ve alttaki zemin kartın rengiyle aydınlanır.",
  hint: "Panellerin üzerine gel, dokun ya da Tab tuşuyla gez.",
  Component: lazy(() =>
    import("../../components/cards/SciFiCards").then((m) => ({ default: m.SciFiCards })),
  ),
  props: [
    docProp(
      "cards",
      "SciFiCard[]",
      "3 örnek panel",
      'Paneller: title, text, glyph ("blades", "prism" veya "hex"), color ve href.',
    ),
    numberProp("glow", 1, [0, 1.5, 0.05], "Neon parıltının gücü."),
    boolProp("grid", true, "Zemindeki ızgarayı gösterir."),
    boolProp("autoPlay", true, "Ziyaretçi dokunana kadar panelleri sırayla çalıştırır."),
    docProp("onSelect", "(card, index) => void", "—", "Bir panele basılınca çağrılır."),
  ],
  shared: ["paused"],
};

export default item;

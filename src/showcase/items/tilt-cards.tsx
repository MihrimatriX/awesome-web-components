import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "tilt-cards",
  title: "Tilt Cards",
  original: "Derinlikli Kartlar",
  exportName: "TiltCards",
  type: "DOM",
  category: "Kart",
  description:
    "Gökyüzü, dağlar, ön plan ve başlık gibi katmanlardan kurulu resimli kartlar. Kart imlece doğru yattıkça katmanlar birbirinden ayrılır, öndeki figür çerçeveden dışarı taşar.",
  hint: "İmleci kartların üzerinde gezdir ya da parmağını yana kaydır. Tab ile seçilen kart kendiliğinden döner.",
  Component: lazy(() =>
    import("../../components/cards/TiltCards").then((m) => ({ default: m.TiltCards })),
  ),
  props: [
    docProp(
      "cards",
      "TiltCard[]",
      "3 örnek kart",
      "Kartlar: title, text, alt, href ve layers. layers, uzaktan yakına dizilmiş saydam resimlerdir; sonuncusu çerçevenin önünde durur.",
    ),
    numberProp("tilt", 16, [0, 30, 1], "Kartın kenarında en çok kaç derece yattığı."),
    numberProp(
      "depth",
      1,
      [0, 2, 0.1],
      "Katmanların birbirinden uzaklığı. 0 düz bir baskı, 2 derin bir kutu gibi görünür.",
    ),
    colorProp("backdrop", "#c5cdec", "Kartların arkasındaki yüzeyin rengi."),
    boolProp(
      "autoPlay",
      true,
      "Ziyaretçi dokunana kadar görünmez bir imleç kartların üzerinde dolaşır.",
    ),
    docProp("onSelect", "(card, index) => void", "—", "Bir karta tıklanınca çağrılır."),
  ],
  shared: ["paused"],
};

export default item;

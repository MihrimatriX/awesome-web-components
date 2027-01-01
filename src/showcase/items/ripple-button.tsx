import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "ripple-button",
  title: "Ripple Button",
  original: "Dalgalı Düğme",
  exportName: "RippleButton",
  type: "DOM",
  category: "Buton",
  description:
    "İmlecin girdiği noktadan renkle dolan, çıktığı noktaya doğru boşalan düğmeler. Yazı, renk sınırının geçtiği yerde tersine döner; tıklama da bir halka dalgası bırakır.",
  hint: "Düğmelere farklı kenarlardan girip çık, tıkla ya da Tab ile gez.",
  Component: lazy(() =>
    import("../../components/buttons/RippleButton").then((m) => ({ default: m.RippleButton })),
  ),
  props: [
    docProp(
      "items",
      "RippleButtonItem[]",
      "3 örnek düğme",
      "Düğmeler: label, color, hoverTextColor, icon ve href.",
    ),
    numberProp("duration", 720, [80, 2000, 20], "Düğmenin dolma süresi (milisaniye)."),
    colorProp("textColor", "#1a181d", "Boş düğmenin yazı ve çerçeve rengi."),
    textProp(
      "background",
      "linear-gradient(160deg, #f7f4ec 0%, #ece7da 100%)",
      "Arka plan; herhangi bir CSS background değeri, transparent da olur.",
    ),
    boolProp("autoPlay", true, "Kimse kullanmazken dalgaları kendiliğinden oynatır."),
    docProp("onSelect", "(item, index) => void", "—", "Bir düğmeye basılınca çağrılır."),
  ],
  shared: ["paused"],
};

export default item;

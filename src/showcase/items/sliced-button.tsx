import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "sliced-button",
  title: "Sliced Button",
  original: "Dilimlenmiş Düğme",
  exportName: "SlicedButton",
  type: "CSS",
  category: "Buton",
  description:
    "İnce yatay dilimlerden oluşan düğmeler. Dilimler sırayla sağa ve sola kayıp ikinci rengi ve yazıyı ortaya çıkarır, sonra küçük bir esnemeyle yerine oturur.",
  hint: "Düğmelerin üzerine gel, dokun ya da Tab ile gez; tıklayınca dilimler bir an kapanıp yeniden açılır.",
  Component: lazy(() =>
    import("../../components/buttons/SlicedButton").then((m) => ({ default: m.SlicedButton })),
  ),
  props: [
    docProp(
      "items",
      "SlicedButtonItem[]",
      "3 örnek düğme",
      "Düğmeler: label, hoverLabel, color, textColor, hoverColor, hoverTextColor ve href.",
    ),
    numberProp("slices", 7, [2, 14, 1], "Yatay dilim sayısı."),
    numberProp("duration", 560, [80, 2000, 20], "Bir dilimin kayma süresi (milisaniye)."),
    numberProp("stagger", 38, [0, 200, 2], "Komşu dilimler arasındaki gecikme (milisaniye)."),
    textProp(
      "background",
      "radial-gradient(90% 120% at 50% 0%, #24212b 0%, #141218 62%, #100e13 100%)",
      "Arka plan; herhangi bir CSS background değeri, transparent da olur.",
    ),
    boolProp("autoPlay", true, "Kimse kullanmazken düğmeleri sırayla açar."),
    docProp("onSelect", "(item, index) => void", "—", "Bir düğmeye basılınca çağrılır."),
  ],
  shared: ["paused"],
};

export default item;

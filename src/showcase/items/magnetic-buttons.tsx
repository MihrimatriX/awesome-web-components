import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "magnetic-buttons",
  title: "Magnetic Buttons",
  original: "Mıknatıslı Düğmeler",
  exportName: "MagneticButtons",
  type: "DOM",
  category: "Buton",
  description:
    "Halkalarına esnek iplerle bağlı, yaklaşan imlece doğru çekilip bırakınca yaylanarak yerine dönen düğmeler. Renk, imlecin geldiği taraftan içeri akar; yazı da gövdeden biraz daha ileri gider.",
  hint: "İmleci düğmelerin yakınında gezdir, farklı kenarlardan girip çık.",
  Component: lazy(() =>
    import("../../components/buttons/MagneticButtons").then((m) => ({
      default: m.MagneticButtons,
    })),
  ),
  props: [
    docProp(
      "items",
      "MagneticButtonsItem[]",
      "2 uzun, 3 yuvarlak düğme",
      "Düğmeler: label, icon, round, color, hoverTextColor ve href.",
    ),
    numberProp("strength", 0.42, [0, 1, 0.02], "Düğmenin imleci ne kadar izlediği."),
    numberProp(
      "reach",
      1.1,
      [0.2, 4, 0.1],
      "Çekimin başladığı uzaklık; düğme yüksekliğinin katı olarak.",
    ),
    colorProp("color", "#1c1338", "Boş düğmelerin, halkaların ve iplerin rengi."),
    colorProp("textColor", "#ffffff", "Boş düğmenin yazı ve ikon rengi."),
    textProp(
      "background",
      "radial-gradient(110% 130% at 50% 0%, #dcd5ff 0%, #c3b6ff 100%)",
      "Arka plan; herhangi bir CSS background değeri, transparent da olur.",
    ),
    boolProp("autoPlay", true, "Kimse kullanmazken düğmeleri bir mıknatıs çeker."),
    docProp("onSelect", "(item, index) => void", "—", "Bir düğmeye basılınca çağrılır."),
  ],
  shared: ["paused"],
};

export default item;

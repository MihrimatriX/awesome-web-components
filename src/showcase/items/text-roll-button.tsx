import { lazy } from "react";
import {
  boolProp,
  colorProp,
  docProp,
  numberProp,
  type ShowcaseItem,
  selectProp,
  textProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "text-roll-button",
  title: "Text Roll Button",
  original: "Harfleri Yuvarlanan Düğme",
  exportName: "TextRollButton",
  type: "CSS",
  category: "Buton",
  description:
    "Üzerine gelince harfleri küçük silindirler gibi tek tek dönen, aynı anda alttan renkle dolan çerçeveli düğmeler. Dönüş, imlecin girdiği harften başlayıp iki yana yayılır.",
  hint: "Düğmelere farklı harflerin üzerinden gir, tıkla ya da Tab ile gez.",
  Component: lazy(() =>
    import("../../components/buttons/TextRollButton").then((m) => ({ default: m.TextRollButton })),
  ),
  props: [
    docProp(
      "items",
      "TextRollButtonItem[]",
      "3 örnek düğme",
      "Düğmeler: label, color, hoverTextColor, icon ve href.",
    ),
    selectProp(
      "roll",
      "drum",
      ["drum", "slide"],
      "Harflerin hareketi: derinlikte dönen silindir ya da düz kayma.",
    ),
    selectProp(
      "origin",
      "pointer",
      ["pointer", "start", "center", "end"],
      "Dönüşün başladığı yer: imlecin altındaki harf, baş, orta ya da son.",
    ),
    numberProp("duration", 620, [80, 2000, 20], "Bir harfin dönme süresi (milisaniye)."),
    numberProp("stagger", 34, [0, 160, 2], "Harfler arasındaki gecikme (milisaniye)."),
    colorProp("color", "#fff6e6", "Boş düğmenin yazı ve çerçeve rengi."),
    textProp(
      "background",
      "radial-gradient(90% 120% at 22% 8%, #4257ff 0%, #2333e6 48%, #1a22c4 100%)",
      "Arka plan; herhangi bir CSS background değeri, transparent da olur.",
    ),
    boolProp("autoPlay", true, "Kimse kullanmazken düğmeleri sırayla kendiliğinden döndürür."),
    docProp("onSelect", "(item, index) => void", "—", "Bir düğmeye basılınca çağrılır."),
  ],
  shared: ["paused"],
};

export default item;

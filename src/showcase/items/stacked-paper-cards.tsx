import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "stacked-paper-cards",
  title: "Stacked Paper Cards",
  original: "Kâğıt Yığını Kartlar",
  exportName: "StackedPaperCards",
  type: "CSS",
  category: "Kart",
  description:
    "Üzerinde çerçeveli sayılar olan beyaz kâğıt kartlar. Üzerine gelince arkalarındaki renkli yapraklar keskin gölgelerle yelpaze gibi açılır ve sayının içi alttan yukarı dolar.",
  hint: "Kartların üzerine gel, dokun ya da Tab ile odaklan. Yaprakların merdiven gibi açılan bir biçimi de var.",
  Component: lazy(() =>
    import("../../components/cards/StackedPaperCards").then((m) => ({
      default: m.StackedPaperCards,
    })),
  ),
  props: [
    docProp(
      "items",
      "PaperCard[]",
      "3 kart",
      "Kartlar: title, isteğe bağlı text, number, color ve href. Sayı verilmezse 01, 02 diye gider.",
    ),
    selectProp(
      "effect",
      "fan",
      ["fan", "stairs"],
      "Yaprakların açılışı: yelpaze gibi dönerek ya da merdiven gibi kayarak.",
    ),
    numberProp("sheets", 4, [1, 6, 1], "Her kartın arkasındaki yaprak sayısı."),
    colorProp("background", "#3bbdb1", "Masanın rengi; gölgeler bu renkten türetilir."),
    boolProp("autoPlay", true, "Biri dokunana kadar kartları sırayla açar."),
    docProp(
      "onSelect",
      "(item, index) => void",
      "—",
      "Açık bir karta tıklandığında çağrılır. Dokunmatik ekranda ilk dokunuş kartı açar.",
    ),
  ],
  shared: ["paused"],
};

export default item;

import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "goo-text",
  title: "Goo Text",
  original: "Jöle Yazı",
  exportName: "GooText",
  type: "SVG",
  category: "Metin",
  description:
    "Düz duran harfler, yumuşak bir merceğin altına girince şişip parlak, rengârenk bir jöleye dönüşür; harfler birbirine karışır ve altlarından damlalar sarkar.",
  hint: "Merceği harflerin üzerinde gezdir; hızlı hareket ettirince jöle gibi sallanır. Basılı tutunca büyür.",
  Component: lazy(() =>
    import("../../components/text/GooText").then((m) => ({ default: m.GooText })),
  ),
  props: [
    textProp("text", "JELLY BEAN", "Yazı. Kısa ve kalın kelimeler en iyi erir."),
    colorProp("color", "#4b1d6b", "Mercek dışındaki düz harflerin rengi."),
    docProp(
      "colors",
      "string[]",
      "altı şeker rengi",
      "Jölenin renkleri; harflere sırayla dağıtılır, komşu renkler birbirine karışır.",
    ),
    colorProp("background", "#ffd3df", "Zemin rengi."),
    numberProp("size", 1, [0.5, 2, 0.05], "Merceğin büyüklüğü."),
    numberProp("swell", 1, [0, 2, 0.1], "Harflerin mercek içinde ne kadar şiştiği."),
    boolProp("drips", true, "Harflerden sarkan damlaları açar."),
  ],
  shared: ["speed", "paused"],
};

export default item;

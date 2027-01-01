import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "focus-text",
  title: "Focus Text",
  original: "Netlenen Yazı",
  exportName: "FocusText",
  type: "DOM",
  category: "Metin",
  description:
    "Akşam ışıklarının önünde bulanık duran büyük bir yazı. Üzerinde gezen yuvarlak mercek harfleri hafifçe büyütüp netler; arkadaki bulanık ışıklar da merceğin içinde minik noktalara döner.",
  hint: "İmleci yazının üzerinde gezdir; durduğunda mercek odağı bulur ve çizgileri renklenir. Basılı tutunca mercek büyür.",
  Component: lazy(() =>
    import("../../components/text/FocusText").then((m) => ({ default: m.FocusText })),
  ),
  props: [
    textProp("text", "Find focus", "Büyük yazı. En iyi bir ile üç kelimede durur."),
    colorProp("color", "#ffffff", "Harflerin ve merceğin çizgilerinin rengi."),
    colorProp("accent", "#ffd166", "Mercek durup netlediğinde çizgilerin aldığı renk."),
    docProp(
      "background",
      "string",
      "mor-turuncu akşam göğü",
      "Arka plan; herhangi bir CSS background değeri.",
    ),
    docProp(
      "lights",
      "string[]",
      "beş sıcak ve soğuk ton",
      "Arkadaki şehir ışıklarının renkleri. Boş liste ışıkları kaldırır.",
    ),
    numberProp("size", 1, [0.5, 2, 0.05], "Merceğin büyüklüğü."),
    numberProp("zoom", 1.14, [1, 1.6, 0.02], "Merceğin içindeki büyütme."),
    numberProp("blur", 1, [0.2, 2, 0.05], "Mercek dışındaki bulanıklığın miktarı."),
  ],
  shared: ["speed", "paused"],
};

export default item;

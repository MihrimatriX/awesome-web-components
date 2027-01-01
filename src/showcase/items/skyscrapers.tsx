import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "skyscrapers",
  title: "Skyscrapers",
  original: "Gökdelenler",
  exportName: "Skyscrapers",
  type: "Canvas",
  category: "3D sahne",
  description:
    "Yukarıdan görünen pastel bir şehir. Gökdelenler yavaş bir dalgayla yükselip sislerin arasına iner; gölgeleri de boylarına göre komşu çatılarda uzayıp kısalır.",
  hint: "İmleci şehrin üzerinde gezdir: yakındaki kuleler yükselir. Tıklarsan o noktadan bir halka yayılır.",
  Component: lazy(() =>
    import("../../components/illustrations/Skyscrapers").then((m) => ({ default: m.Skyscrapers })),
  ),
  props: [
    docProp(
      "colors",
      "string[]",
      "6 pastel renk",
      "Kulelerin renkleri; her kuleye rastgele biri düşer.",
    ),
    colorProp("background", "#35298a", "Kulelerin arasındaki sisin ve sokakların rengi."),
    numberProp(
      "towerSize",
      1,
      [0.5, 2, 0.05],
      "Arsa boyutu: büyüdükçe kuleler irileşir ve sayıları azalır. Çok küçük arsalar geniş kutularda akıcılık için biraz büyütülür.",
    ),
    numberProp(
      "wave",
      1,
      [0, 1.5, 0.05],
      "Dalganın kuleleri ne kadar yükselttiği. 0 iken şehir olduğu gibi durur.",
    ),
    interactiveDoc("Kuleler imlece ve tıklamaya tepki verir."),
  ],
};

export default item;

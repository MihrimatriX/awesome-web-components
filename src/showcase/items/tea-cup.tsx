import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "tea-cup",
  title: "Tea Cup",
  original: "Sıcak Çay Fincanı",
  exportName: "TeaCup",
  type: "DOM + Canvas",
  category: "Çizim",
  description:
    "Akşam ışığında, tabağında duran sıcak bir fincan çay. İnce buhar telleri çaydan yükselir, kıvrılır ve dağılır; çayın yüzeyi hafifçe dalgalanır.",
  hint: "İmleci buharın içinden hızlıca geçir: buhar savrulur, sonra yeniden toplanır.",
  Component: lazy(() =>
    import("../../components/illustrations/TeaCup").then((m) => ({ default: m.TeaCup })),
  ),
  props: [
    numberProp("steam", 1, [0, 2, 0.05], "Buharın miktarı. 0 olunca çay soğumuş görünür."),
    colorProp("steamColor", "#fff6ea", "Buharın rengi."),
    colorProp("teaColor", "#b4511c", "Fincandaki içeceğin rengi."),
    colorProp("cupColor", "#f6ecdd", "Fincanın ve tabağın rengi."),
    colorProp(
      "accentColor",
      "#d8643a",
      "Fincanın alt yarısındaki sırın ve tabaktaki halkanın rengi.",
    ),
    colorProp("wallColor", "#3f6461", "Duvarın rengi; ışık ve gölgeler bu renkten türetilir."),
    interactiveDoc("İmleç veya parmak buharı karıştırsın."),
  ],
};

export default item;

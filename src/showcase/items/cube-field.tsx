import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "cube-field",
  title: "Cube Field",
  original: "Küp Tarlası",
  exportName: "CubeField",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Beyaz küplerden oluşan izometrik bir zemin. İmlecin altındaki küpler canlı renklerle yükselip yavaşça geri iner, boştayken de rastgele küpler kendiliğinden çıkar.",
  hint: "İmleci zeminde gezdir; tıklayınca küplerin arasında halka hâlinde bir dalga yayılır.",
  Component: lazy(() =>
    import("../../components/effects/CubeField").then((m) => ({ default: m.CubeField })),
  ),
  props: [
    docProp(
      "colors",
      "string[]",
      '["#ff2f55", "#8a2be2", "#2563ff", "#ff6a3d", "#12b5e5"]',
      "Yükselen küplerin alabileceği renkler.",
    ),
    colorProp("cubeColor", "#ffffff", "Dinlenen küplerin rengi."),
    numberProp(
      "cubeSize",
      76,
      [24, 160, 2],
      "Orta boy bir kutuda küp genişliği (piksel); kutuyla birlikte ölçeklenir. Büyük kutularda en fazla yaklaşık 700 küp çizilir.",
    ),
    numberProp("reach", 2.2, [0.5, 8, 0.1], "İmlecin çevresinde kaç küpün birlikte yükseleceği."),
    numberProp("popRate", 6, [0, 40, 1], "Saniyede kendiliğinden yükselen küp sayısı."),
    interactiveDoc("İmlece ve dokunmaya tepki verir."),
  ],
  shared: ["speed", "quality", "paused"],
};

export default item;

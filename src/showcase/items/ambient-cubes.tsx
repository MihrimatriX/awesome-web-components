import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "ambient-cubes",
  title: "Ambient Cubes",
  original: "Işık Saçan Küpler",
  exportName: "AmbientCubes",
  type: "CSS",
  category: "3D sahne",
  description:
    "Üstü koyu, yanları ışıldayan küpler havada süzülerek ağır ağır döner ve altlarındaki zemine renkli ışık düşürür. Küp yükseldikçe zemindeki ışık yayılıp solar. Sahnenin tamamı CSS 3D ile çizilir.",
  hint: "“glow” ve “lift” değerleriyle oyna: ışığın zemine nasıl yayıldığını göreceksin.",
  Component: lazy(() =>
    import("../../components/loops/AmbientCubes").then((m) => ({ default: m.AmbientCubes })),
  ),
  props: [
    docProp(
      "colors",
      "readonly string[]",
      '["#17ff9b", "#a24bff", "#ff4338"]',
      "Her renk için bir küp (1-5). İlk küp en büyüğüdür.",
    ),
    numberProp("glow", 1, [0, 1, 0.05], "Zemine düşen ışığın gücü."),
    numberProp(
      "lift",
      1,
      [0, 2, 0.1],
      "Küplerin ne kadar yükselip alçaldığı; 0 ise sabit kalırlar.",
    ),
    boolProp(
      "tiles",
      true,
      "Zemindeki karo çizgilerini gösterir; çizgiler ışık düşen yerde belirir.",
    ),
    colorProp("background", "#07080c", "Odanın rengi."),
  ],
  shared: ["speed", "paused"],
};

export default item;

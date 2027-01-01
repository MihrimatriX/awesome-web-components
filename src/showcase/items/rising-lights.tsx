import { lazy } from "react";
import { boolProp, colorProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "rising-lights",
  title: "Rising Lights",
  original: "Yükselen Işıklar",
  exportName: "RisingLights",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Karanlıkta farklı derinlik, hız ve parlaklıkta yükselen ince ışık çizgileri. Her çizginin ucunda parlak bir boncuk var; bazıları yolun sonunda sönüp kıvılcımlara dağılır.",
  hint: "Rengi ve iz uzunluğunu değiştir; animasyon baştan başlamadan uyum sağlar.",
  Component: lazy(() =>
    import("../../components/canvas/RisingLights").then((m) => ({ default: m.RisingLights })),
  ),
  props: [
    colorProp("color", "#22ff4a", "Çizgilerin, parıltının ve kıvılcımların rengi."),
    numberProp(
      "density",
      1,
      [0.2, 3, 0.1],
      "Işık sayısı çarpanı. Temel sayı kutunun genişliğine göre belirlenir.",
    ),
    numberProp("trail", 1, [0.2, 2.5, 0.1], "Boncukların arkasındaki çizgilerin uzunluk çarpanı."),
    boolProp(
      "sparks",
      true,
      "Parlak boncuklardan dökülen ve sönen ışıklardan saçılan kıvılcımlar.",
    ),
  ],
};

export default item;

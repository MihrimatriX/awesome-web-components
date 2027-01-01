import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "gradient-stroke-text",
  title: "Gradient Stroke Text",
  original: "Renkleri Akan Konturlu Yazı",
  exportName: "GradientStrokeText",
  type: "CSS",
  category: "Metin",
  description:
    "Kalın başlığın konturu boyunca renkler akar; harflerin içi ise bardağa dolan su gibi aşağıdan dalgalanarak dolar. Kontur her boyutta keskindir, çizgiler harflerin içinde üst üste binmez.",
  hint: "Harflerin üzerinde gez, her biri kendi rengiyle dolsun. Tıkladığında (ya da klavyede Enter ile) başlığın tamamı dolar, bir daha tıkladığında boşalır.",
  Component: lazy(() =>
    import("../../components/text/GradientStrokeText").then((m) => ({
      default: m.GradientStrokeText,
    })),
  ),
  props: [
    textProp("text", "MAKE WAVES", "Başlık. Uzun metinler satırlara bölünür."),
    docProp(
      "colors",
      "string[]",
      "6 renk",
      "Kontur boyunca akan renkler; harfler de sırayla bu renklerle dolar.",
    ),
    colorProp("background", "#fff8ec", "Kâğıdın ve boş harflerin rengi."),
    numberProp("strokeWidth", 1, [0.5, 2, 0.1], "Konturun harflere göre kalınlığı."),
    boolProp("autoPlay", true, "Kimse dokunmazken harflerin içinden bir renk dalgası geçer."),
    boolProp("defaultFilled", false, "Harfler başlangıçta dolu olsun mu?"),
    docProp("filled", "boolean", "—", "Doluluk durumunu dışarıdan yönetmek için."),
    docProp(
      "onFilledChange",
      "(filled: boolean) => void",
      "—",
      "Başlığın tamamı dolduğunda ya da boşaldığında çağrılır.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

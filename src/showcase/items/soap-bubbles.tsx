import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "soap-bubbles",
  title: "Soap Bubbles",
  original: "Sabun Baloncukları",
  exportName: "SoapBubbles",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Yumuşak bir fonda salınarak yükselen gerçekçi sabun baloncukları. Gökkuşağı renkleri, gerçek sabun zarındaki gibi zarın kalınlığından hesaplanır.",
  hint: "Fareyi hızla geçirerek baloncukları it, tıklayıp patlat. Boş bir yere tıklarsan yeni baloncuklar üflenir.",
  Component: lazy(() =>
    import("../../components/canvas/SoapBubbles").then((m) => ({ default: m.SoapBubbles })),
  ),
  props: [
    numberProp(
      "density",
      1,
      [0.2, 3, 0.1],
      "Baloncuk sayısı çarpanı. Temel sayı kutunun boyutuna göre belirlenir.",
    ),
    numberProp("size", 1, [0.4, 2, 0.1], "Baloncukların boyut çarpanı."),
    numberProp(
      "iridescence",
      1,
      [0, 1, 0.05],
      "Gökkuşağı parıltısının gücü: 0'da baloncuk renksiz ve saydamdır.",
    ),
    colorProp("background", "#7fcac8", "Fonun ana rengi; açık ve koyu uçları ondan karıştırılır."),
    interactiveDoc("Baloncuklar fareyle itilsin ve tıklayınca patlasın."),
    docProp(
      "onPop",
      "(popped: number) => void",
      "—",
      "Kullanıcı bir baloncuk patlattığında o ana kadarki toplam sayıyla çağrılır.",
    ),
  ],
};

export default item;

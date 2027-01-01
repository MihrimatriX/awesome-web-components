import { lazy } from "react";
import {
  boolProp,
  colorProp,
  interactiveDoc,
  numberProp,
  type ShowcaseItem,
  selectProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "arrow-field",
  title: "Arrow Field",
  original: "Ok Tarlası",
  exportName: "ArrowField",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Canlı sarı zemindeki küçük okların hepsi imleci gösterir ve onu biraz gecikmeyle izler. İmlece yakın olanlar büyür ve renk değiştirir.",
  hint: "İmleci gezdir ya da parmağını yana sürükle. Tıklayınca oklar dalga dalga sırtını dönüp geri gelir.",
  Component: lazy(() =>
    import("../../components/effects/ArrowField").then((m) => ({ default: m.ArrowField })),
  ),
  props: [
    colorProp("background", "#ffd60a", "Zeminin rengi."),
    colorProp("color", "#1d1b2e", "Uzaktaki okların ve ortadaki diskin rengi."),
    colorProp("nearColor", "#ff3b1f", "İmlece yakın okların rengi."),
    selectProp(
      "shape",
      "arrow",
      ["arrow", "needle", "pin"],
      "Alanı dolduran biçim: ok, iki renkli pusula iğnesi ya da başlı iğne.",
    ),
    numberProp(
      "gap",
      46,
      [22, 90, 1],
      "Orta boy bir kutuda oklar arasındaki uzaklık (piksel). Kutunun boyutuna göre hafifçe ölçeklenir.",
    ),
    numberProp(
      "lag",
      0.5,
      [0, 1, 0.05],
      "Okların ne kadar geriden geldiği: 0 hemen döner, 1 ağır ağır salınarak döner.",
    ),
    boolProp("marker", true, "Okların gösterdiği diski çizer."),
    interactiveDoc("Oklar imleci izler, tıklayınca dalga yayılır."),
  ],
};

export default item;

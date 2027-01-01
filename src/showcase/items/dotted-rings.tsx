import { lazy } from "react";
import { colorProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "dotted-rings",
  title: "Dotted Rings",
  original: "Noktalı Halkalar",
  exportName: "DottedRings",
  type: "Canvas",
  category: "Döngü",
  description:
    "Parlayan noktalardan oluşan iki halka yavaşça döner ve durmadan birbirine nokta fırlatır. Her nokta karşıya yay çizerek geçer, havada renk değiştirir ve tam boş kalan yere oturur.",
  hint: "“jumpEvery” değerini 1 yap: bütün noktalar karşıya geçmeye başlar.",
  Component: lazy(() =>
    import("../../components/loops/DottedRings").then((m) => ({ default: m.DottedRings })),
  ),
  props: [
    numberProp("dots", 44, [16, 96, 1], "Her halkadaki nokta sayısı."),
    numberProp(
      "jumpEvery",
      3,
      [1, 8, 1],
      "Kaç noktada birinin karşıya atlayacağı. Küçük değer daha hareketlidir.",
    ),
    numberProp("dotSize", 1, [0.4, 2, 0.1], "Nokta boyutu çarpanı."),
    colorProp("color", "#4dff88", "Birinci halkadaki noktaların rengi."),
    colorProp("secondColor", "#1fe5c3", "İkinci halkadaki noktaların rengi."),
    colorProp("background", "#050d09", "Arka plan rengi."),
  ],
};

export default item;

import { lazy } from "react";
import {
  colorProp,
  docProp,
  interactiveDoc,
  numberProp,
  type ShowcaseItem,
  selectProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "plus-pattern",
  title: "Plus Pattern",
  original: "Artı Deseni",
  exportName: "PlusPattern",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Sık dizilmiş artı işaretleri dalga dalga dönüp çarpıya, sonra yeniden artıya dönüşür. Her dalga işaretlerin rengini de değiştirir, desen afiş gibi yeniden kurulur.",
  hint: "Herhangi bir yere tıkla ya da dokun: dalga oradan yayılır. İmlecin altındaki işaretler büyüyüp döner.",
  Component: lazy(() =>
    import("../../components/effects/PlusPattern").then((m) => ({ default: m.PlusPattern })),
  ),
  props: [
    docProp(
      "colors",
      "readonly string[]",
      '["#ff4b2b", "#fff1dc", "#3d6bff"]',
      "İşaretlerin renkleri (1-6). Her dalgada işaret sıradaki renge geçer.",
    ),
    colorProp("background", "#121016", "İşaretlerin arkasındaki renk."),
    selectProp(
      "mark",
      "plus",
      ["plus", "bar", "mixed"],
      "Desenin parçaları: artı, tek çubuk ya da ikisi dönüşümlü.",
    ),
    numberProp(
      "gap",
      22,
      [16, 90, 1],
      "Orta boy bir kutuda işaretler arasındaki uzaklık (piksel). Kutunun boyutuna göre hafifçe ölçeklenir.",
    ),
    numberProp("thickness", 0.2, [0.06, 0.34, 0.01], "Çubukların kalınlığı, aralığa oranla."),
    numberProp(
      "interval",
      2.6,
      [0, 10, 0.2],
      "Kendiliğinden başlayan dalgalar arasındaki süre (saniye, en az 0,8). 0 olursa yalnızca tıklayınca dalga başlar.",
    ),
    interactiveDoc("Tıklayınca dalga başlatır ve imlecin altındaki işaretleri büyütür."),
  ],
};

export default item;

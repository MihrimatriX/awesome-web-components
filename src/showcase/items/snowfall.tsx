import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "snowfall",
  title: "Snowfall",
  original: "Kar Yağışı",
  exportName: "Snowfall",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Sessiz bir kış gecesinde küçük bir köye lapa lapa kar yağar. Kar, tepelerde ve çatılarda gerçekten birikir; bacalardan duman tüter.",
  hint: "Fareyi hızla geçir: rüzgâr taneleri savurur, yerdeki ve çatılardaki karı kaldırır.",
  Component: lazy(() =>
    import("../../components/canvas/Snowfall").then((m) => ({ default: m.Snowfall })),
  ),
  props: [
    numberProp("density", 1, [0.2, 3, 0.1], "Yağan karın yoğunluk çarpanı."),
    numberProp("wind", 0.25, [-1, 1, 0.05], "Sürekli esen rüzgârın yönü ve gücü."),
    numberProp(
      "buildUp",
      1,
      [0, 4, 0.1],
      "Karın tepelerde ve çatılarda birikme hızı; 0 olursa birikmez.",
    ),
    colorProp("lightColor", "#ffc164", "Evlerin pencerelerindeki ışığın rengi."),
    interactiveDoc("Fare hareketi rüzgâr gibi karı savursun."),
  ],
};

export default item;

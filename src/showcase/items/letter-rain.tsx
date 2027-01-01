import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "letter-rain",
  title: "Letter Rain",
  original: "Harf Yağmuru",
  exportName: "LetterRain",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Işıldayan bir buluttan harf ve rakam yağar. Her karakter ıslak zemine çarpınca seker, küçük bir ışık halkası bırakır ve söner.",
  hint: "Fareyi gezdir, bulut ağır ağır peşinden gelsin. Tıklayınca kısa bir sağanak başlar.",
  Component: lazy(() =>
    import("../../components/canvas/LetterRain").then((m) => ({ default: m.LetterRain })),
  ),
  props: [
    textProp(
      "text",
      "ABCDEFGHJKLMNPRSTUVWXYZ0123456789&?",
      "Yağan karakterler; rastgele seçilir. Harf, rakam, sembol veya emoji olabilir.",
    ),
    colorProp("color", "#ffb545", "Parıltının, düşen karakterlerin ve sıçramaların rengi."),
    colorProp("background", "#2a1245", "Bulutun arkasındaki gecenin rengi."),
    numberProp("density", 1, [0.2, 3, 0.1], "Yağmurun yoğunluk çarpanı."),
    numberProp("size", 1, [0.5, 2, 0.1], "Karakterlerin boyut çarpanı."),
    interactiveDoc("Bulut fareyi izlesin ve tıklayınca sağanak başlasın."),
  ],
};

export default item;

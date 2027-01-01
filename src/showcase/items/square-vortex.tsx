import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "square-vortex",
  title: "Square Vortex",
  original: "Kare Girdabı",
  exportName: "SquareVortex",
  type: "Canvas",
  category: "Döngü",
  description:
    "İç içe halkalardaki küçük kareler merkezden yayılan bir dalgayla büyüyüp döner ve derin bir tünel hissi verir. Döngünün başı ve sonu belli olmaz.",
  hint: "İmleci gezdirerek tünelin ucunu eğ. Yönü tersine çevir veya kıvrım değerini değiştir.",
  Component: lazy(() =>
    import("../../components/loops/SquareVortex").then((m) => ({ default: m.SquareVortex })),
  ),
  props: [
    colorProp("color", "#12c8f4", "Karelerin ana rengi."),
    colorProp("glowColor", "#d6fbff", "Karelerin üzerinden geçen parlamanın rengi."),
    numberProp("rings", 11, [4, 16, 1], "Merkezle kenar arasındaki halka sayısı."),
    numberProp("squares", 20, [8, 32, 1], "Her halkadaki kare sayısı."),
    numberProp(
      "twist",
      75,
      [-180, 180, 5],
      "Karelerin yol boyunca merkezin çevresinde kaç derece döndüğü.",
    ),
    selectProp("direction", "out", ["out", "in"], "Kareler dışarı mı akar, merkeze mi çekilir."),
    colorProp("background", "#020d13", "Arka plan rengi."),
    interactiveDoc("Tünelin uzak ucu imlece doğru eğilir."),
  ],
};

export default item;

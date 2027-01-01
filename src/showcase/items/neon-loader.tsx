import { lazy } from "react";
import {
  boolProp,
  colorProp,
  docProp,
  numberProp,
  type ShowcaseItem,
  selectProp,
  textProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "neon-loader",
  title: "Neon Loader",
  original: "Neon Yükleyici",
  exportName: "NeonLoader",
  type: "CSS",
  category: "Yükleyici",
  description:
    "Parlak bir zeminin üzerinde duran neon halka; ışığı ve yansıması yere düşer. Dört türü var: kuyruklu ışık, sırayla şişen lambalar, ters yönde dönen iki yay ve dalga yayan halka.",
  hint: "Türü değiştir, sonra iki rengi ve kalınlığı dene.",
  Component: lazy(() =>
    import("../../components/loaders/NeonLoader").then((m) => ({ default: m.NeonLoader })),
  ),
  props: [
    selectProp(
      "variant",
      "comet",
      ["comet", "dots", "duo", "pulse"],
      "Halkanın türü: kuyruklu ışık, lambalar, iki yay veya dalgalar.",
    ),
    colorProp("color", "#19e3ff", "Ana neon rengi."),
    colorProp("accent", "#ff2fb9", "Kuyruğun ucunda ve ikinci yayda görünen ikinci renk."),
    textProp(
      "label",
      "Loading...",
      "Halkanın içindeki yazı; ekran okuyucular da okur. Sonundaki üç nokta sırayla yanıp söner, boş bırakılırsa yazı gizlenir.",
    ),
    numberProp("thickness", 1, [0.5, 2, 0.1], "Işığın kalınlığı."),
    boolProp("reflection", true, "Halkanın yerdeki yansımasını gösterir."),
    docProp(
      "background",
      "string",
      "koyu gradyan",
      "Arka plan; herhangi bir CSS background değeri.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "ink-cursor",
  title: "Ink Cursor",
  original: "Mürekkep İmleci",
  exportName: "InkCursor",
  type: "Canvas",
  category: "İmleç",
  description:
    "İmleç, kâğıt üzerinde gezen ıslak bir mürekkep damlasıdır. Hızlanınca kuyruğu damlacıklara ayrılır, yavaşlayınca yeniden birleşir; kâğıda işleyen leke ise kenarlarından kuruyup solar.",
  hint: "İmleci hızlıca savur, sonra dur. Mürekkep sıçratmak için tıkla.",
  Component: lazy(() =>
    import("../../components/cursor/InkCursor").then((m) => ({ default: m.InkCursor })),
  ),
  props: [
    colorProp("color", "#14141c", "Mürekkebin rengi."),
    colorProp("stainColor", "#3d4f86", "Lekenin kururken döndüğü renk."),
    numberProp("size", 1, [0.4, 2.5, 0.1], "Damlanın boyutu."),
    numberProp(
      "tail",
      1,
      [0, 2.5, 0.1],
      "Damlacık kuyruğunun uzunluğu. 0'da yalnızca damla kalır.",
    ),
    numberProp(
      "dryTime",
      7,
      [0, 20, 0.5],
      "Lekenin kuruyup kaybolması için geçen süre (saniye). 0'da leke bırakmaz.",
    ),
    colorProp("background", "#f2e7d3", "Kâğıdın rengi."),
    interactiveDoc("İmleci ve dokunuşu izler. Kapalıyken damla kendi başına daireler çizer."),
  ],
};

export default item;

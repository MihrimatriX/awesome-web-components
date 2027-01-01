import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "diamond-menu",
  title: "Diamond Menu",
  original: "Elmas Menü",
  exportName: "DiamondMenu",
  type: "CSS",
  category: "Menü",
  description:
    "Köşesi üstünde duran kare düğmelerden bir menü. Üzerine gelinen elmasın çevresini neon bir çizgi dolaşır, ikonu aşağıdan yukarı renkle dolar ve komşuları ona yer açar. Dar kutularda iç içe geçen iki sıraya dönüşür.",
  hint: "Elmasların üzerinde gezin, dokun ya da Tab tuşuyla ilerle.",
  Component: lazy(() =>
    import("../../components/navigation/DiamondMenu").then((m) => ({ default: m.DiamondMenu })),
  ),
  props: [
    docProp(
      "items",
      "DiamondMenuItem[]",
      "6 örnek öğe",
      "Öğeler: label, icon ve isteğe bağlı href, color. href verilirse öğe bir bağlantı olur.",
    ),
    docProp(
      "onSelect",
      "(item, index) => void",
      "—",
      "Bir elmasa tıklanınca, dokununca ya da klavyeyle basılınca çağrılır.",
    ),
    docProp("colors", "string[]", "6 neon renk", "Sırayla kullanılan neon renkler."),
    colorProp("background", "#14161c", "Elmasların arkasındaki renk."),
    numberProp("push", 1, [0, 2, 0.1], "Komşuların ne kadar kenara çekileceği."),
    boolProp("labels", true, "Yanan elmasın adını menünün altına yazar."),
    boolProp("autoPlay", true, "Menü kullanılana kadar elmasları sırayla yakar."),
  ],
  shared: ["paused"],
};

export default item;

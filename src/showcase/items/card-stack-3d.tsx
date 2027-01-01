import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "card-stack-3d",
  title: "Card Stack 3D",
  original: "3D Kart Dizisi",
  exportName: "CardStack3D",
  type: "CSS",
  category: "Kart",
  description:
    "Yandan görünen, gökkuşağı renklerinde yarı saydam levhalardan oluşan uzun bir 3D dizi. Seçilen kart yükselip sana döner, diğerleri dalga halinde yer açar.",
  hint: "İmleci ya da parmağını dizinin üzerinde gezdir; klavyede ok tuşları, Home ve End de çalışır.",
  Component: lazy(() =>
    import("../../components/cards/CardStack3D").then((m) => ({ default: m.CardStack3D })),
  ),
  props: [
    docProp(
      "items",
      "StackCard[]",
      "16 kart",
      "Kartlar, arkadan öne: title, isteğe bağlı text, icon (simge adı ya da kendi öğen) ve color. Renk verilmezse gökkuşağı paylaştırılır.",
    ),
    docProp("value", "number", "—", "Yükselen kartın sırasını dışarıdan yönetir."),
    numberProp("defaultValue", 5, [0, 15, 1], "İlk açılışta yükselen kartın sırası."),
    boolProp("autoPlay", true, "Biri dokunana kadar kartları kendi kendine gezer."),
    colorProp("background", "#e9ebf5", "Dizinin arkasındaki renk."),
    docProp(
      "onValueChange",
      "(index: number) => void",
      "—",
      "Başka bir kart yükseldiğinde çağrılır.",
    ),
    docProp(
      "onSelect",
      "(item, index) => void",
      "—",
      "Bir karta tıklandığında, dokunulduğunda ya da Enter'a basıldığında çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "direction-tiles",
  title: "Direction Tiles",
  original: "Yönü Bilen Karolar",
  exportName: "DirectionTiles",
  type: "DOM",
  category: "Görsel",
  description:
    "İmleç resme hangi kenardan girerse renkli katman da oradan girer, hangi kenardan çıkarsa oradan çıkar. Açılan resim öne gelirken komşuları ondan uzağa doğru yatar.",
  hint: "İmleci karolara farklı yönlerden sok, dokun ya da Tab ve ok tuşlarıyla gez. Uzun kutuda şerit dikey olur.",
  Component: lazy(() =>
    import("../../components/images/DirectionTiles").then((m) => ({ default: m.DirectionTiles })),
  ),
  props: [
    docProp(
      "images",
      "DirectionTile[]",
      "5 hazır manzara",
      "Resimler: src, alt, title, text, color (katmanın rengi) ve href.",
    ),
    numberProp("lean", 30, [0, 50, 1], "Komşu resimlerin yana yatma açısı, derece olarak."),
    colorProp("backdrop", "#dbe4ea", "Resimlerin arkasındaki duvarın rengi."),
    boolProp(
      "autoPlay",
      true,
      "Ziyaretçi dokunana kadar küçük bir halkayı resimlerin üzerinde gezdirir.",
    ),
    docProp(
      "onSelect",
      "(image, index) => void",
      "—",
      "Resme tıklanınca ya da Enter'a basılınca çağrılır. Dokunmatik ekranda ilk dokunuş yalnızca açar.",
    ),
  ],
  shared: ["paused"],
};

export default item;

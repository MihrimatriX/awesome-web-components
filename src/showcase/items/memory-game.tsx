import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "memory-game",
  title: "Memory Game",
  original: "Hafıza Oyunu",
  exportName: "MemoryGame",
  type: "DOM",
  category: "Oyun",
  description:
    "Kapalı kartları ikişer ikişer çevirip eşlerini bulduğun oyun. Kartlar üç boyutlu döner, bulunan eşler kıvılcım saçar; hamle ve süre sayılır, kartlar kutunun biçimine göre dizilir.",
  hint: "Bir karta tıkla, sonra eşini bul. Klavyede ok tuşlarıyla gez, Enter ile çevir.",
  Component: lazy(() =>
    import("../../components/games/MemoryGame").then((m) => ({ default: m.MemoryGame })),
  ),
  props: [
    numberProp(
      "pairs",
      9,
      [2, 12, 1],
      "Masadaki çift sayısı, yani oyunun boyu. Değişince yeni oyun dağıtılır.",
    ),
    colorProp("color", "#e8472f", "Kartların arka yüzünün rengi."),
    colorProp("background", "#ffd9b8", "Masanın rengi."),
    numberProp(
      "seed",
      7,
      [1, 99, 1],
      "İlk karışımı seçer. Aynı sayı her zaman aynı kartları dağıtır.",
    ),
    boolProp("autoPlay", true, "Biri kartlara dokunana kadar oyunu kendi kendine gösterir."),
    docProp(
      "faces",
      "(IconName | MemoryGameFace)[]",
      "12 hazır çizim",
      "Kartların yüzleri: hazır ikon adları ya da name ile birlikte image veya content içeren kendi resimlerin.",
    ),
    docProp(
      "labels",
      "Partial<MemoryGameLabels>",
      "İngilizce metinler",
      "Başlık, sayaç, düğme ve ekran okuyucu metinleri. Başka bir dil için değiştir.",
    ),
    docProp(
      "onMove",
      "(moves: number) => void",
      "—",
      "Her ikinci karttan sonra toplam deneme sayısıyla çağrılır.",
    ),
    docProp(
      "onWin",
      "(result: { moves: number; seconds: number }) => void",
      "—",
      "Son çift bulununca deneme sayısı ve süreyle çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

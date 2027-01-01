import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "fifteen-puzzle",
  title: "Fifteen Puzzle",
  original: "On Beş Taş Bulmacası",
  exportName: "FifteenPuzzle",
  type: "DOM",
  category: "Oyun",
  description:
    "Kenarları pahlı sarı taşlarla oynanan kaydırmalı sayı bulmacası. Karışım her zaman çözülebilir; bütün bir sıra tek hamlede kayar, hamle ve süre sayılır, çözülen tahta konfetiyle kutlanır.",
  hint: "Boşlukla aynı sıradaki bir taşa tıkla ya da taşı sürükle. Tahta odaktayken ok tuşları da çalışır.",
  Component: lazy(() =>
    import("../../components/games/FifteenPuzzle").then((m) => ({ default: m.FifteenPuzzle })),
  ),
  props: [
    numberProp("size", 4, [3, 5, 1], "Bir kenardaki taş sayısı. Değişince yeni oyun dağıtılır."),
    numberProp(
      "mix",
      200,
      [1, 300, 1],
      "Taşları karıştıran rastgele hamle sayısı. Küçük sayılar kolay oyun verir.",
    ),
    numberProp(
      "seed",
      15,
      [1, 99, 1],
      "İlk dağıtımı seçer. Aynı sayı her zaman aynı tahtayı verir.",
    ),
    selectProp(
      "image",
      "",
      ["", "fjord", "dunes", "forest", "aurora", "coast", "city", "canyon", "meadow"],
      "Taşlara resim koyar: hazır bir manzaranın adı ya da bir resim adresi.",
    ),
    colorProp("color", "#ffd54a", "Sayı taşlarının rengi."),
    colorProp("background", "#9fd6b8", "Tahtanın çevresindeki zeminin rengi."),
    docProp(
      "labels",
      "Partial<FifteenPuzzleLabels>",
      "İngilizce metinler",
      "Başlık, sayaç, düğme ve ekran okuyucu metinleri. Başka bir dil için değiştir.",
    ),
    docProp(
      "onMove",
      "(moves: number) => void",
      "—",
      "Her hamleden sonra toplam hamle sayısıyla çağrılır.",
    ),
    docProp(
      "onSolve",
      "(result: { moves: number; seconds: number }) => void",
      "—",
      "Bulmaca çözülünce hamle sayısı ve süreyle çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

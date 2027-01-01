import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "tic-tac-toe",
  title: "Tic-Tac-Toe",
  original: "XOX Oyunu",
  exportName: "TicTacToe",
  type: "DOM",
  category: "Oyun",
  description:
    "Cam karolar üzerinde oynanan XOX. İşaretler fırça gibi kendi kendini çizer, kazanan üçlünün üzerinden parlak bir çizgi geçer; bilgisayara karşı ya da iki kişi oynanır, skor tutulur.",
  hint: "Bir kareye tıkla ya da yandaki taşı tahtaya sürükle. Klavyede ok tuşları ve Enter çalışır.",
  Component: lazy(() =>
    import("../../components/games/TicTacToe").then((m) => ({ default: m.TicTacToe })),
  ),
  props: [
    selectProp(
      "opponent",
      "computer",
      ["computer", "friend"],
      "Rakip: bilgisayar ya da aynı cihazı paylaşan ikinci kişi.",
    ),
    selectProp(
      "level",
      "normal",
      ["easy", "normal", "hard"],
      'Bilgisayarın ustalığı. "hard" hiç kaybetmez.',
    ),
    colorProp("xColor", "#ffd23f", "X işaretlerinin rengi."),
    colorProp("oColor", "#62f5d8", "O işaretlerinin rengi."),
    colorProp("background", "#4a25d6", "Zeminin ana rengi. Kenarlara doğru kendiliğinden ısınır."),
    boolProp("autoPlay", true, "Biri tahtaya dokunana kadar oyunu kendi kendine gösterir."),
    docProp(
      "labels",
      "Partial<TicTacToeLabels>",
      "İngilizce metinler",
      "Oyuncu adları, durum yazıları, düğme ve ekran okuyucu metinleri. Başka bir dil için değiştir.",
    ),
    docProp(
      "onMove",
      '(cell: number, mark: "x" | "o") => void',
      "—",
      "Her işaretten sonra, bilgisayarınkiler dahil, çağrılır. Kareler sol üstten başlayıp 0'dan 8'e kadar sayılır.",
    ),
    docProp(
      "onRoundEnd",
      "(result: TicTacToeResult) => void",
      "—",
      "Tur bitince kazanan, kazanan kareler ve skorla çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

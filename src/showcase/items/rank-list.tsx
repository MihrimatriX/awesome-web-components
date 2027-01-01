import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "rank-list",
  title: "Rank List",
  original: "Sıralama Listesi",
  exportName: "RankList",
  type: "CSS",
  category: "Kart",
  description:
    "Beyaz kartlardan bir puan tablosu. Üzerine gelinen satır dev sıra numarasıyla öne çıkar, diğerleri geriye yatıp hafifçe bulanıklaşır; sıralama değişince satırlar yeni yerlerine kayar.",
  hint: "Satırların üzerinde gezin, dokun ya da Tab tuşuyla ilerle.",
  Component: lazy(() =>
    import("../../components/cards/RankList").then((m) => ({ default: m.RankList })),
  ),
  props: [
    docProp(
      "items",
      "RankListItem[]",
      "5 örnek satır",
      "Birinciden sonuncuya satırlar: name ve isteğe bağlı id, detail, score, color. Yeni bir sıra verince satırlar yerlerine kayar, yanlarında kaç basamak değiştikleri görünür.",
    ),
    textProp(
      "unit",
      "pts",
      "Sayı olarak verilen puanların yanına küçük yazılan birim. Boş bırakılırsa görünmez.",
    ),
    colorProp("background", "#3452ff", "Zeminin rengi; açık ve koyu tonları bundan üretilir."),
    boolProp(
      "autoPlay",
      false,
      "Kullanıcı dokunana ya da odaklanana kadar satırları sırayla öne çıkarır. Örnek verilerde sıralamayı da değiştirir.",
    ),
    docProp(
      "onSelect",
      "(item: RankListItem, rank: number) => void",
      "—",
      "Bir satır tıklanınca satır ve 1'den başlayan sırası ile çağrılır.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

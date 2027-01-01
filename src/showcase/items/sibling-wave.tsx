import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "sibling-wave",
  title: "Sibling Wave",
  original: "Komşu Dalgası",
  exportName: "SiblingWave",
  type: "DOM",
  category: "İmleç",
  description:
    "Üzerine gelinen çubuk en uzun hâlini alır, komşuları yumuşak bir düşüşle onu izler ve neon renklere bürünür. Dalga imleçle birlikte kayar, boştayken kendi kendine gezinir.",
  hint: "İmleci çubukların üzerinde gezdir; klavyede Tab ile odaklanıp ok tuşlarını kullan.",
  Component: lazy(() =>
    import("../../components/effects/SiblingWave").then((m) => ({ default: m.SiblingWave })),
  ),
  props: [
    numberProp("bars", 32, [5, 80, 1], "Çubuk sayısı."),
    docProp(
      "colors",
      "string[]",
      '["#22d3ee", "#4f7cff", "#b14bff", "#ff3d9a"]',
      "İlk çubuktan son çubuğa uzanan neon renkler.",
    ),
    numberProp("spread", 6, [1, 30, 1], "Her iki yanda kaç komşunun dalgaya katılacağı."),
    colorProp("barColor", "#232c45", "Dinlenen çubuğun rengi."),
    colorProp("background", "#090c17", "Zemin rengi; yansıma bu renge karışarak kaybolur."),
    interactiveDoc("İmlece, dokunmaya ve klavyeye tepki verir."),
    docProp(
      "onActiveChange",
      "(index: number | null) => void",
      "—",
      "Etkin çubuk değişince çubuğun sıra numarasıyla (0'dan başlar), çubuklardan ayrılınca null ile çağrılır.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

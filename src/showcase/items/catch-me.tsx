import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "catch-me",
  title: "Catch Me",
  original: "Yakala Beni",
  exportName: "CatchMe",
  type: "DOM",
  category: "Oyun",
  description:
    "İmleçten kaçan haylaz bir jöle. Yaylanarak zıplar, esner, dil çıkarır ve laf atar; kaçtıkça yorulur, nefesi kesilince yakalanır. Kaçış ve yakalama sayıları tutulur.",
  hint: "Üstüne git, kaçtıkça peşini bırakma; yorulunca tıkla. Telefonda dokun, klavyede Enter'a bas.",
  Component: lazy(() =>
    import("../../components/games/CatchMe").then((m) => ({ default: m.CatchMe })),
  ),
  props: [
    textProp("text", "Catch me!", "Karnındaki yazı."),
    numberProp("stamina", 7, [1, 20, 1], "Nefesi kesilmeden önce kaç kez kaçabildiği."),
    numberProp(
      "reach",
      1,
      [0.2, 3, 0.1],
      "İmleci ne kadar uzaktan fark ettiği. 1 yaklaşık kendi boyu kadardır.",
    ),
    colorProp("color", "#6d3bff", "Jölenin rengi."),
    colorProp("background", "#c8f23c", "Zeminin rengi."),
    boolProp("autoPlay", true, "Biri devralana kadar çizilmiş bir imleç onu kovalar."),
    docProp(
      "labels",
      "Partial<CatchMeLabels>",
      "İngilizce metinler",
      "Konuşma balonundaki sözler ve sayaç adları. Başka bir dil için değiştir.",
    ),
    docProp(
      "onDodge",
      "(dodges: number) => void",
      "—",
      "Her kaçıştan sonra, son yakalamadan beri kaç kez kaçtığıyla çağrılır.",
    ),
    docProp(
      "onCatch",
      "(dodges: number, catches: number) => void",
      "—",
      "Yakalanınca, kaç kaçış sürdüğü ve toplam yakalama sayısıyla çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

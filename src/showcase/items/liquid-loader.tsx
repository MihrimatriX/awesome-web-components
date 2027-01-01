import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "liquid-loader",
  title: "Liquid Loader",
  original: "Sıvı Yükleyici",
  exportName: "LiquidLoader",
  type: "Canvas",
  category: "Yükleyici",
  description:
    "Parlak damlalar iki uçtan yola çıkar, birbirinin içinden geçer; aralarında sıvı köprüler uzar ve kopar. Sıvının dış çizgisi her karede hesaplandığı için her boyutta keskin kalır.",
  hint: "Yapışkanlığı 0 ile 1 arasında gezdir, sonra damla sayısını 2 yap.",
  Component: lazy(() =>
    import("../../components/loaders/LiquidLoader").then((m) => ({ default: m.LiquidLoader })),
  ),
  props: [
    docProp(
      "colors",
      "string[]",
      '["#7a3cff", "#ff3d8b", "#ff9d2e"]',
      "Sıvının soldan sağa renkleri; iki veya daha fazla.",
    ),
    numberProp("drops", 6, [2, 10, 1], "Damla sayısı; yarısı soldan, yarısı sağdan başlar."),
    numberProp(
      "stickiness",
      0.7,
      [0, 1, 0.05],
      "Damlaların birbirini ne kadar uzaktan tuttuğu; büyüdükçe köprüler uzar.",
    ),
    colorProp("background", "#ffeee6", "Arka planın rengi."),
  ],
  shared: ["speed", "quality", "paused"],
};

export default item;

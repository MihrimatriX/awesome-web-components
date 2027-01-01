import { lazy } from "react";
import { colorProp, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "walking-man",
  title: "Walking Man",
  original: "Yürüyen Adam",
  exportName: "WalkingMan",
  type: "SVG",
  category: "Çizim",
  description:
    "Uzun paltolu bir adam sokakta yürür; arkasında evler, ağaçlar ve sokak lambaları farklı hızlarda akar, gün doğumundan geceye ışık değişir. Diz ve kalça açıları ayakların yere bastığı noktadan hesaplandığı için ayaklar kaymaz.",
  hint: "speed ile adımlarını hızlandır, time ile günün bir anını seç.",
  Component: lazy(() =>
    import("../../components/illustrations/WalkingMan").then((m) => ({ default: m.WalkingMan })),
  ),
  props: [
    selectProp(
      "time",
      "cycle",
      ["cycle", "dawn", "day", "dusk", "night"],
      "Günün tamamı ya da tek bir anı: şafak, gündüz, gün batımı, gece.",
    ),
    numberProp("dayLength", 48, [12, 180, 4], "Bir günün kaç saniye sürdüğü (speed 1 iken)."),
    colorProp("coatColor", "#f2a93b", "Paltonun rengi."),
    colorProp("accentColor", "#d9483b", "Berenin, atkının ve çorapların rengi."),
    colorProp("trouserColor", "#2b3a63", "Pantolonun rengi."),
    colorProp("skinColor", "#e7ac86", "Ten rengi."),
  ],
  shared: ["speed", "paused"],
};

export default item;

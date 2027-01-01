import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "neon-arrows",
  title: "Neon Arrows",
  original: "Neon Oklar",
  exportName: "NeonArrows",
  type: "SVG",
  category: "Döngü",
  description:
    "Renkli neon oklar bir girdaptan çözülür, ortadan hızla süzülür ve karşıdaki girdaba sarılarak söner. Her ok kendi izini çizer, arkadaki öndekinin kuyruğunu kovalar.",
  hint: "Tek bir okun yolunu izlemek için “count” değerini 1 yap.",
  Component: lazy(() =>
    import("../../components/loops/NeonArrows").then((m) => ({ default: m.NeonArrows })),
  ),
  props: [
    numberProp("count", 8, [1, 12, 1], "Ok sayısı."),
    docProp(
      "colors",
      "string[]",
      '["#2fb4ff", "#3dff8f", "#ff3d9a", "#ff9a2e"]',
      "Ok renkleri, sırayla kullanılır.",
    ),
    numberProp("thickness", 1, [0.5, 2, 0.1], "Çizgi kalınlığı çarpanı."),
    numberProp("glow", 1, [0, 1.5, 0.1], "Neon ışımasının gücü."),
    colorProp("background", "#07070f", "Arka plan rengi."),
  ],
  shared: ["speed", "paused"],
};

export default item;

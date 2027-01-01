import { lazy } from "react";
import { colorProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "infinite-stairs",
  title: "Infinite Stairs",
  original: "Sonsuz Merdiven",
  exportName: "InfiniteStairs",
  type: "CSS",
  category: "Çizim",
  description:
    "Kemerli bir pencerenin ardında hiç bitmeyen bir merdiven kayar, küçük bir top basamak basamak yukarı zıplar. Top basamağa değince ezilir, havada uzar; döngünün ek yeri görünmez.",
  hint: "Kutuyu daralt: kemerler azalır, dar ve uzun kutuda tek büyük pencere kalır.",
  Component: lazy(() =>
    import("../../components/illustrations/InfiniteStairs").then((m) => ({
      default: m.InfiniteStairs,
    })),
  ),
  props: [
    numberProp("bounce", 1, [0.5, 1.6, 0.05], "Topun ne kadar yükseğe zıpladığı."),
    colorProp("ballColor", "#f4623f", "Topun rengi."),
    colorProp("stairColor", "#fff0d6", "Merdivenin ve pencere çerçevesinin rengi."),
    colorProp("skyColor", "#22386f", "Gökyüzünün rengi; gölgeler de bu renkle karıştırılır."),
    colorProp("sunColor", "#fbb84a", "Güneşin ve ışıklı nişlerin rengi."),
    colorProp("wallColor", "#e9765b", "Pencerenin bulunduğu duvarın rengi."),
  ],
  shared: ["speed", "paused"],
};

export default item;

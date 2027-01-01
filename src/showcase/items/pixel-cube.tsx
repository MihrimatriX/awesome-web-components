import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "pixel-cube",
  title: "Pixel Cube",
  original: "Piksel Küp",
  exportName: "PixelCube",
  type: "DOM + Canvas",
  category: "3D sahne",
  description:
    "Yüzleri küçük pencerelerle kaplı koyu bir küp ağır ağır döner; pencereler gece şehri gibi rastgele yanar ve söner. Ara sıra bir ışık dalgası kenarları aşarak küpün öbür yüzüne kadar yayılır. WebGL kullanmaz.",
  hint: "Küpü sürükleyip savur, bir pencereye tıklayıp oradan ışık dalgası başlat. Klavyede ok tuşları döndürür, Enter dalga başlatır.",
  Component: lazy(() =>
    import("../../components/loops/PixelCube").then((m) => ({ default: m.PixelCube })),
  ),
  props: [
    numberProp("cells", 8, [3, 14, 1], "Küpün bir kenarındaki pencere sayısı."),
    numberProp("litRatio", 0.16, [0.02, 0.7, 0.02], "Aynı anda yanan pencerelerin oranı."),
    colorProp("color", "#ffffff", "Yanan pencerelerin rengi."),
    colorProp("accentColor", "#ffd29a", "Yaklaşık her dört ışıktan birinin rengi."),
    colorProp("cubeColor", "#1d2129", "Küpün kendi rengi."),
    colorProp("background", "#08090c", "Arka plan rengi."),
    interactiveDoc("Sürükleme, tıklama ve klavyeyle döndürme açık olsun mu?"),
  ],
  shared: ["speed", "paused"],
};

export default item;

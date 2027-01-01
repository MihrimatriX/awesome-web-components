import { lazy } from "react";
import { colorProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "spotlight-text",
  title: "Spotlight Text",
  original: "Spot Işığı Yazısı",
  exportName: "SpotlightText",
  type: "DOM",
  category: "Metin",
  description:
    "Koyu duvarda zar zor seçilen dev bir yazı. İmleci yumuşakça izleyen yuvarlak ışığın içinde yazı siyah beyaza döner; istenirse ışığın altında bambaşka bir kelime çıkar.",
  hint: "İmleci yazının üzerinde gezdir, ışığı büyütmek için basılı tut. Dokunmadığında ışık kendi kendine dolaşır.",
  Component: lazy(() =>
    import("../../components/text/SpotlightText").then((m) => ({ default: m.SpotlightText })),
  ),
  props: [
    textProp(
      "text",
      "SPOTLIGHT",
      "Büyük yazı. En iyi bir ile üç kelimede durur; uzun metin satırlara bölünür.",
    ),
    textProp("revealText", "", "Yalnızca ışığın içinde görünen yazı. Boşsa text kullanılır."),
    colorProp("color", "#ffffff", "Işığın rengi."),
    colorProp("inkColor", "#0b0b0d", "Işığın içindeki harflerin rengi."),
    colorProp("background", "#232326", "Duvarın rengi."),
    numberProp("size", 1, [0.5, 2, 0.05], "Işığın büyüklüğü."),
    numberProp(
      "smoothing",
      0.7,
      [0, 1, 0.05],
      "Işığın imleci ne kadar geriden izlediği. 0 imlece yapışır, 1 arkasından süzülür.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

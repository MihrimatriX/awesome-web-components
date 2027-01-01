import { lazy } from "react";
import { colorProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "parallax-text",
  title: "Parallax Text",
  original: "Paralaks Yazı",
  exportName: "ParallaxText",
  type: "DOM",
  category: "Metin",
  description:
    "Bir köşeyi dönen yazı: aydınlık duvarda dolu, karanlık duvarda yalnızca çizgi. Köşe imleci izlerken harflerin katmanları ters yöne kayar ve duvarların eğimi bakış yüksekliğine göre değişir.",
  hint: "İmleci sağa sola gezdirince köşe, yukarı aşağı gezdirince duvarların eğimi değişir.",
  Component: lazy(() =>
    import("../../components/text/ParallaxText").then((m) => ({ default: m.ParallaxText })),
  ),
  props: [
    textProp("text", "OTHER SIDE", "Köşeyi dönen yazı."),
    colorProp("fillColor", "#ff4a2b", "Dolu yarının rengi."),
    colorProp("outlineColor", "#ffc9ae", "Çizgi yarının rengi."),
    colorProp("leftBackground", "#ffe2d1", "Sol duvarın rengi."),
    colorProp("rightBackground", "#2b1259", "Sağ duvarın rengi."),
    numberProp("angle", 11, [0, 20, 1], "Duvarların eğimi (derece)."),
    numberProp("strength", 1, [0, 2, 0.1], "Katmanların köşeye ters yönde ne kadar kaydığı."),
  ],
  shared: ["speed", "paused"],
};

export default item;

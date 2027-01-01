import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "snake-border-button",
  title: "Snake Border Button",
  original: "Yılan Kenarlı Buton",
  exportName: "SnakeBorderButton",
  type: "SVG",
  category: "Buton",
  description:
    "Neon butonların kenarında kısa bir ışık yılan gibi dolaşır. Üzerine gelince ışık turunu tamamlayıp kenarı kapatır, ardından butonun yüzü aydınlanır ve parlak zemine rengi vurur.",
  hint: "Butonların üzerine gel ya da Tab tuşuyla aralarında dolaş; basılı tutunca içeri çökerler.",
  Component: lazy(() =>
    import("../../components/buttons/SnakeBorderButton").then((m) => ({
      default: m.SnakeBorderButton,
    })),
  ),
  props: [
    docProp(
      "buttons",
      "{ label: string; color?: string; href?: string; onPress?: () => void }[]",
      "3 buton",
      "Butonlar; tek öğe verirsen tek buton çizilir.",
    ),
    numberProp("snakeLength", 30, [6, 60, 1], "Dolaşan ışığın uzunluğu: kenarın yüzdesi."),
    textProp("radius", "0.7em", "Köşe yuvarlaklığı: piksel sayısı ya da CSS uzunluğu."),
    colorProp("background", "#0a0d14", "Karanlık odanın rengi."),
    boolProp("autoPlay", true, "Kimse dokunmazken butonları sırayla yakar."),
  ],
  shared: ["speed", "paused"],
};

export default item;

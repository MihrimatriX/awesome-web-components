import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "liquid-ripple-cards",
  title: "Liquid Ripple Cards",
  original: "Dalgalanan Kartlar",
  exportName: "LiquidRippleCards",
  type: "DOM + Canvas",
  category: "Kart",
  description:
    "Resimleri su yüzeyi gibi davranan kartlar. İmleç suyu karıştırır, dalgalar kenarlardan sekip resmi büker ve ışığı kırar; su durulunca geriye düz resim kalır.",
  hint: "İmleci resmin üzerinde gezdir, tıklayıp taş at. Klavyede Tab ve Enter aynı işi görür.",
  Component: lazy(() =>
    import("../../components/cards/LiquidRippleCards").then((m) => ({
      default: m.LiquidRippleCards,
    })),
  ),
  props: [
    docProp(
      "cards",
      "LiquidRippleCard[]",
      "3 örnek kart",
      "Kartlar: src, alt, title, text ve href. Başka siteden gelen resim CORS izni vermiyorsa düz kalır.",
    ),
    numberProp("strength", 1, [0, 3, 0.1], "Dalgaların resmi ne kadar büktüğü."),
    numberProp(
      "calm",
      1,
      [0.2, 3, 0.1],
      "Suyun ne çabuk durulduğu. Küçük değerde uzun süre çalkalanır.",
    ),
    colorProp("backdrop", "#d9e6ea", "Kartların arkasındaki yüzeyin rengi."),
    boolProp("autoPlay", true, "Ziyaretçi suya dokunana kadar arada bir taş atar."),
    docProp("onSelect", "(card, index) => void", "—", "Bir karta tıklanınca çağrılır."),
  ],
  shared: ["paused"],
};

export default item;

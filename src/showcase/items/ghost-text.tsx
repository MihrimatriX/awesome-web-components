import { lazy } from "react";
import { colorProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "ghost-text",
  title: "Ghost Text",
  original: "Hayalet Yazı",
  exportName: "GhostText",
  type: "DOM",
  category: "Metin",
  description:
    "Kan kırmızısı neon harfler, imleç yanlarından geçtikçe tek tek dumana dönüşüp dağılır, sonra ağır ağır yeniden toplanır. Yakındaki harfler de mesafelerine göre etkilenir.",
  hint: "İmleci harflerin üzerinden geçir; duman hareketin yönüne savrulur. Dokunmadığında yazının içinden hayaletimsi bir dalga geçer.",
  Component: lazy(() =>
    import("../../components/text/GhostText").then((m) => ({ default: m.GhostText })),
  ),
  props: [
    textProp("text", "PHANTOM", "Dumana dönüşen yazı."),
    colorProp("color", "#ff1626", "Neonun ve dumanın rengi."),
    colorProp("background", "#090203", "Harflerin arkasındaki zeminin rengi."),
    numberProp("reach", 1, [0.4, 3, 0.1], "İmlecin kaç komşu harfi etkilediği."),
    numberProp("drift", 1, [0, 2, 0.1], "Dumanın dağılmadan önce ne kadar yükselip savrulduğu."),
  ],
  shared: ["speed", "paused"],
};

export default item;

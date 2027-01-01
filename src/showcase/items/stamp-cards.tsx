import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "stamp-cards",
  title: "Stamp Cards",
  original: "Pul Kartlar",
  exportName: "StampCards",
  type: "SVG",
  category: "Kart",
  description:
    "Tırtıklı kenarı çevresinde hiç durmadan akan, canlı renkli posta pulları. Açılan pulda resim küçülür, yazı yukarı kayar ve üstüne posta damgası vurulur; kenar her boyutta eksiz birleşir.",
  hint: "Pulların üzerine gel, dokun ya da Tab ile odaklan; açılan pulun kenarı hızlanır.",
  Component: lazy(() =>
    import("../../components/cards/StampCards").then((m) => ({ default: m.StampCards })),
  ),
  props: [
    docProp(
      "items",
      "StampCard[]",
      "3 pul",
      "Pullar: title, isteğe bağlı text, icon (simge adı ya da kendi öğen), color, value (köşedeki sayı) ve href.",
    ),
    selectProp(
      "edge",
      "stamp",
      ["stamp", "wave"],
      "Kenarın biçimi: pul gibi delikli ya da dalga gibi çıkıntılı.",
    ),
    colorProp("background", "#fbeed6", "Pulların arkasındaki kâğıdın rengi."),
    boolProp("stripes", true, "Kutunun çevresindeki uçak postası çizgileri."),
    boolProp("autoPlay", true, "Biri dokunana kadar pulları sırayla açar."),
    docProp(
      "onSelect",
      "(item, index) => void",
      "—",
      "Açık bir pula tıklandığında çağrılır. Dokunmatik ekranda ilk dokunuş pulu açar.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

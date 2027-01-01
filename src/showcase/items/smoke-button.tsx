import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "smoke-button",
  title: "Smoke Button",
  original: "Dumanlı Buton",
  exportName: "SmokeButton",
  type: "DOM + Canvas",
  category: "Buton",
  description:
    "Üzerine gelince koyu butonun arkasından yumuşak bir duman yükselir, imlece doğru hafifçe yönelir ve imleç ayrılınca dağılır. Hava temizlenince canvas döngüsü durur.",
  hint: "Üzerine gel, imleci dumanın içinde gezdir; tıklayınca daha güçlü bir duman çıkar.",
  Component: lazy(() =>
    import("../../components/buttons/SmokeButton").then((m) => ({ default: m.SmokeButton })),
  ),
  props: [
    textProp("label", "Ignite", "Butonun yazısı."),
    colorProp("smokeColor", "#d5dbe6", "Dumanın rengi."),
    colorProp(
      "glowColor",
      "#8aa4ff",
      "Butonun arkasından gelip yakındaki dumana vuran ışığın rengi.",
    ),
    numberProp("density", 1, [0.3, 2, 0.1], "Duman miktarı."),
    colorProp("background", "#121317", "Arka plan rengi."),
    docProp("href", "string", "—", "Verilirse buton yerine bağlantı oluşturur."),
    docProp("onPress", "() => void", "—", "Tıklama, dokunma, Enter veya boşluk tuşuyla çağrılır."),
    boolProp("autoPlay", true, "Kimse kullanmazken hafif bir duman çıkarır."),
  ],
  shared: ["speed", "quality", "paused"],
};

export default item;

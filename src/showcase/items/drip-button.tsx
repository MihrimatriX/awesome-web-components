import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "drip-button",
  title: "Drip Button",
  original: "Damlayan Buton",
  exportName: "DripButton",
  type: "DOM + Canvas",
  category: "Buton",
  description:
    "Bal gibi parlak bir buton: üzerine gelince kenarları kabarır, damlalar uzayıp koparak alttaki birikintiye düşer. SVG filtresi yerine sıvının dış hattı çizildiği için her çözünürlükte keskindir; her şey durulunca animasyon da durur.",
  hint: "İmleci butonun kenarlarında gezdir; tıklayınca etrafa damlalar sıçrar.",
  Component: lazy(() =>
    import("../../components/buttons/DripButton").then((m) => ({ default: m.DripButton })),
  ),
  props: [
    textProp("label", "Drizzle", "Butonun yazısı."),
    colorProp("color", "#ffb01f", "Sıvının rengi; koyu ve açık tonlar bundan türetilir."),
    docProp("textColor", "string", "—", "Yazı rengi. Verilmezse sıvının rengine göre seçilir."),
    colorProp("background", "#fdeccb", "Arka plan rengi."),
    numberProp("flow", 1, [0.3, 2, 0.1], "Ne kadar çok damladığı ve sıçradığı."),
    boolProp("pool", true, "Kutunun altında damlaları toplayan birikintiyi gösterir."),
    docProp("href", "string", "—", "Verilirse buton yerine bağlantı oluşturur."),
    docProp("onPress", "() => void", "—", "Tıklama, dokunma, Enter veya boşluk tuşuyla çağrılır."),
    boolProp("autoPlay", true, "Kimse kullanmazken hafif hafif damlar."),
  ],
  shared: ["speed", "quality", "paused"],
};

export default item;

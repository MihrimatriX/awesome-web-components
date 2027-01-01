import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "circle-text",
  title: "Circle Text",
  original: "Çember Yazılı Rozetler",
  exportName: "CircleText",
  type: "DOM",
  category: "Metin",
  description:
    "Yazısı kenarını tam dolanan, birbirine değen dişliler gibi dönen yuvarlak rozetler. İmleçle birlikte döner, üzerine gelinen rozetin harfleri dışarı doğru açılır.",
  hint: "İmleci rozetlerin çevresinde çevir: yazılar seninle döner. Üzerine gelince harfler açılır, tıklayınca rozet hızla döner.",
  Component: lazy(() =>
    import("../../components/text/CircleText").then((m) => ({ default: m.CircleText })),
  ),
  props: [
    docProp(
      "items",
      "CircleTextItem[]",
      "3 rozet",
      "Rozetler: yazı (kısaysa çemberi birkaç kez dolanır), simge, renk, harf rengi ve istenirse bağlantı adresi. Kutuya sığan en büyük boyda dizilirler.",
    ),
    colorProp("background", "#ffc8dd", "Rozetlerin arkasındaki duvarın rengi."),
    numberProp("spread", 1, [0, 1, 0.05], "Rozet açılınca harflerin ne kadar yayıldığı."),
    interactiveDoc("Rozetler imleçle birlikte döner ve açılır."),
    docProp(
      "onSelect",
      "(item, index) => void",
      "—",
      "Bir rozet tıklandığında ya da klavyeyle seçildiğinde çağrılır.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

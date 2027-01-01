import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "bubble-button",
  title: "Bubble Button",
  original: "Baloncuklu Buton",
  exportName: "BubbleButton",
  type: "DOM + Canvas",
  category: "Buton",
  description:
    "İçinde yumuşak, yarı saydam diskler süzülen cam bir buton. Diskler imlecin çevresinde toplanıp iç içe geçer; tıklayınca baloncuk olup dışarı saçılır, yukarı süzülür ve patlar.",
  hint: "İmleci butonun içinde yavaşça gezdir, sonra tıkla.",
  Component: lazy(() =>
    import("../../components/buttons/BubbleButton").then((m) => ({ default: m.BubbleButton })),
  ),
  props: [
    textProp("label", "Make it pop", "Butonun yazısı."),
    colorProp("color", "#4b2bd6", "Disklerin altında kalan buton zemininin rengi."),
    docProp("bubbleColors", "string[]", "4 renk", "Disklerin ve baloncukların renkleri."),
    colorProp("textColor", "#ffffff", "Yazı rengi."),
    colorProp("background", "#e9e6ff", "Arka plan rengi."),
    numberProp("count", 38, [6, 90, 1], "Butonun içindeki disk sayısı; küçük kutularda azalır."),
    docProp("href", "string", "—", "Verilirse buton yerine bağlantı oluşturur."),
    docProp("onPress", "() => void", "—", "Tıklama, dokunma, Enter veya boşluk tuşuyla çağrılır."),
    boolProp("autoPlay", true, "Kimse kullanmazken diskleri kendiliğinden toplar ve patlatır."),
  ],
  shared: ["speed", "quality", "paused"],
};

export default item;

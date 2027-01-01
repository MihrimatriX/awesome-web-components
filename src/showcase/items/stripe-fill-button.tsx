import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "stripe-fill-button",
  title: "Stripe Fill Button",
  original: "Çizgilerle Dolan Buton",
  exportName: "StripeFillButton",
  type: "DOM + Canvas",
  category: "Buton",
  description:
    "Onlarca ince dikey çizgiden oluşan bir buton. Üzerine gelince çizgiler perde gibi yukarı ve aşağı fırlar, imlecin girdiği yerden başlayarak birleşip parlak, dolu bir yüzeye dönüşür; yazı da dolan kısımda renk değiştirir.",
  hint: "Butona farklı kenarlardan gir; dolgu imlecin olduğu yerden başlar. Tıklayınca çizgiler yeniden fırlar.",
  Component: lazy(() =>
    import("../../components/buttons/StripeFillButton").then((m) => ({
      default: m.StripeFillButton,
    })),
  ),
  props: [
    textProp("label", "Curtain up", "Butonun yazısı."),
    colorProp("color", "#c9ff4a", "Çizgilerin ve dolan yüzeyin ana rengi."),
    colorProp("accent", "#2fe6a6", "Çizgilere karışan ikinci renk."),
    numberProp(
      "lines",
      84,
      [24, 160, 1],
      "Butonu oluşturan çizgi sayısı. Küçük butonlarda azalır.",
    ),
    textProp("radius", "0.28em", "Köşe yuvarlaklığı: piksel sayısı ya da CSS uzunluğu."),
    colorProp("background", "#071613", "Arka plan rengi."),
    boolProp("curtain", true, "Butonun arkasındaki uzun ve soluk çizgileri gösterir."),
    docProp("href", "string", "—", "Verilirse buton yerine bağlantı oluşturur."),
    docProp("onPress", "() => void", "—", "Tıklama, dokunma, Enter veya boşluk tuşuyla çağrılır."),
    boolProp("autoPlay", true, "Kimse kullanmazken çizgileri kendi kendine kapatıp açar."),
  ],
  shared: ["speed", "quality", "paused"],
};

export default item;

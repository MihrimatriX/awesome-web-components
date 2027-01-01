import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "gradient-edge-button",
  title: "Gradient Edge Button",
  original: "Gradyan Kenarlı Buton",
  exportName: "GradientEdgeButton",
  type: "CSS",
  category: "Buton",
  description:
    "Kıl inceliğinde gradyan kenarlığı olan koyu bir buton. Üzerine gelince ışıklar kenar boyunca sabit hızla dolaşır, yüzey hafifçe yükselir. Küçük bir kutuya konduğunda kutuyu tamamen doldurur.",
  hint: "Üzerine gel ve basılı tut; yüzeydeki yumuşak ışık imleci izler.",
  Component: lazy(() =>
    import("../../components/buttons/GradientEdgeButton").then((m) => ({
      default: m.GradientEdgeButton,
    })),
  ),
  props: [
    textProp("label", "LAUNCH", "Butonun yazısı."),
    colorProp("from", "#2ee6c8", "Kenarlığın sol üstteki rengi."),
    colorProp("to", "#ff4f9a", "Kenarlığın sağ alttaki rengi."),
    textProp("radius", "0.62em", "Köşe yuvarlaklığı: piksel sayısı ya da CSS uzunluğu."),
    docProp("href", "string", "—", "Verilirse buton yerine bağlantı oluşturur."),
    docProp("onPress", "() => void", "—", "Tıklama, dokunma, Enter veya boşluk tuşuyla çağrılır."),
    boolProp("disabled", false, "Butonu soluklaştırır ve basılmasını engeller."),
    colorProp(
      "background",
      "#17181c",
      "Arka plan rengi. 120 pikselden alçak kutularda arka plan çizilmez.",
    ),
    boolProp("autoPlay", true, "Kimse dokunmazken kenarda hafif bir ışık dolaştırır."),
  ],
  shared: ["paused"],
};

export default item;

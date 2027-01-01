import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "glow-glass-buttons",
  title: "Glow Glass Buttons",
  original: "Işıyan Cam Butonlar",
  exportName: "GlowGlassButtons",
  type: "CSS",
  category: "Buton",
  description:
    "Buzlu cam butonların alt ve üst kenarında küçük birer neon çubuk yanar. Üzerine gelince ışık büyüyüp camın arkasını doldurur ve yüzeyden ince bir parıltı geçer.",
  hint: "Butonların üzerine gel, dokun ya da Tab tuşuyla aralarında gez.",
  Component: lazy(() =>
    import("../../components/buttons/GlowGlassButtons").then((m) => ({
      default: m.GlowGlassButtons,
    })),
  ),
  props: [
    docProp(
      "buttons",
      "{ label: string; color?: string; href?: string; onPress?: () => void }[]",
      "6 örnek buton",
      "Butonlar: yazı, ışık rengi ve isteğe bağlı bağlantı ya da tıklama işlevi.",
    ),
    numberProp(
      "blur",
      10,
      [0, 30, 1],
      "Camın arkasındaki ışığı ne kadar bulanıklaştırdığı (piksel).",
    ),
    selectProp(
      "shape",
      "pill",
      ["pill", "soft"],
      "Köşe biçimi: tam yuvarlak ya da hafif yumuşatılmış.",
    ),
    colorProp("background", "#1a0638", "Arka planın ana rengi."),
    boolProp("autoPlay", true, "Kimse dokunana kadar butonları sırayla yakar."),
  ],
  shared: ["paused"],
};

export default item;

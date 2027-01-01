import { lazy } from "react";
import { colorProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "wavy-loading-text",
  title: "Wavy Loading Text",
  original: "Dalgalı Yükleniyor Yazısı",
  exportName: "WavyLoadingText",
  type: "CSS",
  category: "Yükleyici",
  description:
    "Harfleri sırayla zıplayıp bembeyaz parlayan bir yükleme yazısı. Her harf parlak zemine yansır, yere indiğinde altında bir ışık halkası bırakır. Ekran okuyucular yazıyı durum bilgisi olarak okur.",
  hint: "Metni kendi mesajınla değiştir; birden çok kelime dar kutularda alt satıra geçer.",
  Component: lazy(() =>
    import("../../components/text/WavyLoadingText").then((m) => ({ default: m.WavyLoadingText })),
  ),
  props: [
    textProp("text", "LOADING...", "Zıplayan yazı."),
    colorProp("color", "#454d8c", "Bekleyen harflerin rengi."),
    colorProp("glowColor", "#7d9bff", "Parlayan harfin çevresindeki ışığın tonu."),
    colorProp(
      "background",
      "#0f1129",
      "Arka planın ve parlak zeminin rengi. Koyu tonlarda harfler daha iyi parlar.",
    ),
    numberProp("jump", 0.42, [0.1, 0.8, 0.02], "Zıplama yüksekliği (harf boyuna oranla)."),
  ],
  shared: ["speed", "paused"],
};

export default item;

import { lazy } from "react";
import { docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "circular-progress",
  title: "Circular Progress",
  original: "Dairesel İlerleme Çubuğu",
  exportName: "CircularProgress",
  type: "CSS",
  category: "Saat ve sayaç",
  description:
    "Çizgili bir kadran üzerinde dolan, ucu parlayan ilerleme halkaları. İlk göründüğünde sayı sıfırdan sayar; değer değişince halka kaldığı yerden yeni değere akar. Animasyon tümüyle CSS ile yapılır.",
  hint: "Süreyi ve kalınlığı değiştir; halkalar yeniden başlamaz.",
  Component: lazy(() =>
    import("../../components/numbers/CircularProgress").then((m) => ({
      default: m.CircularProgress,
    })),
  ),
  props: [
    docProp(
      "items",
      "{ value: number; label?: string; color?: string }[]",
      "4 örnek halka",
      "Her kayıt bir halka çizer: 0–100 arası değer, ad ve renk.",
    ),
    numberProp("thickness", 8, [3, 16, 1], "Halkanın kalınlığı, çapının yüzdesi olarak."),
    numberProp(
      "tickCount",
      60,
      [0, 120, 4],
      "Halkanın boş kısmındaki çizgi sayısı; 0 verilirse düz bir halka çizilir.",
    ),
    numberProp("duration", 1.6, [0.2, 6, 0.1], "Dolma süresi (saniye)."),
    textProp("unit", "%", "Sayının yanındaki birim."),
    docProp(
      "background",
      "string",
      "koyu gradyan",
      "Arka plan; herhangi bir CSS background değeri.",
    ),
  ],
  shared: ["paused"],
};

export default item;

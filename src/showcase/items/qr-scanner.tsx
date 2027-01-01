import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "qr-scanner",
  title: "QR Scanner",
  original: "QR Kod Tarayıcı",
  exportName: "QrScanner",
  type: "SVG",
  category: "Çizim",
  description:
    "Kamera çerçevesindeki kodun üzerinden ışık çizgisi geçer; altındaki kareler şişip renk değiştirir, köşe işaretleri her dönüşte yeniden odaklanır. Yalnızca görseldir: hazır desen veri taşımaz, kamera da açılmaz.",
  hint: "Farklı bir desen için seed değerini değiştir.",
  Component: lazy(() =>
    import("../../components/illustrations/QrScanner").then((m) => ({ default: m.QrScanner })),
  ),
  props: [
    numberProp("seed", 7, [1, 60, 1], "Hazır deseni seçer. Desen gerçek bir QR kod değildir."),
    docProp(
      "image",
      "string",
      "—",
      "Hazır desenin yerine gösterilecek kendi kodunun adresi: beyaz zeminde koyu bir görsel.",
    ),
    colorProp("color", "#e5195f", "Işığın ve geçtiği karelerin rengi."),
    colorProp("inkColor", "#1e1822", "Kodun, köşe işaretlerinin ve alt yazının rengi."),
    colorProp("background", "#ffc62b", "Kodun üzerinde durduğu yüzeyin rengi."),
    textProp("caption", "Scanning code…", "Çerçevenin altındaki yazı; boş bırakılırsa görünmez."),
  ],
  shared: ["speed", "paused"],
};

export default item;

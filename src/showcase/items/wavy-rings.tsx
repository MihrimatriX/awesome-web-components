import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "wavy-rings",
  title: "Wavy Rings",
  original: "Dalgalanan Halkalar",
  exportName: "WavyRings",
  type: "CSS",
  category: "Döngü",
  description:
    "Üst üste dizilmiş yassı halkalardan bir kule. Halkalar sırayla yükselip alçaldığı için kulenin içinden yukarı doğru bir dalga geçer, tepedeki top da bu dalgayla zıplar. Koni, iğ ve kum saati biçimleri vardır.",
  hint: "“variant” ile kulenin biçimini, “wave” ile dalganın yüksekliğini değiştir.",
  Component: lazy(() =>
    import("../../components/loops/WavyRings").then((m) => ({ default: m.WavyRings })),
  ),
  props: [
    selectProp(
      "variant",
      "cone",
      ["cone", "spindle", "hourglass"],
      "Kulenin biçimi: koni, iğ veya kum saati.",
    ),
    numberProp("rings", 16, [6, 28, 1], "Halka sayısı."),
    numberProp(
      "wave",
      1,
      [0, 1.5, 0.05],
      "Dalganın yüksekliği; 0 olunca halkalar eşit aralıkla durur.",
    ),
    docProp(
      "colors",
      "readonly string[]",
      '["#4a2be0", "#ff3d81", "#ffc93c"]',
      "En alttan en üstteki halkaya doğru renkler (1-6); aradakiler karıştırılır.",
    ),
    boolProp("ball", true, "Dalganın tepesinde zıplayan topu gösterir."),
    docProp(
      "background",
      "string",
      "sıcak krem gradyan",
      "Kutunun arka planı; her CSS background değeri kullanılabilir.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

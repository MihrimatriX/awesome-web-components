import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "smoke-cursor",
  title: "Smoke Cursor",
  original: "Duman İmleci",
  exportName: "SmokeCursor",
  type: "Canvas",
  category: "İmleç",
  description:
    "İmleç, kendi gölgesinde kıvrılan hacimli bir duman çizer; duman döne döne yükselir ve incelerek dağılır. Hareketi küçük bir akışkan simülasyonu hesaplar, bu yüzden hızlı geçişler dumanı gerçekten savurur.",
  hint: "İmleci yavaşça gezdir, sonra dumanın içinden hızla geç. Tıklayınca yoğun bir duman halkası çıkar.",
  Component: lazy(() =>
    import("../../components/cursor/SmokeCursor").then((m) => ({ default: m.SmokeCursor })),
  ),
  props: [
    colorProp("color", "#f6ecdf", "Dumanın ışık alan yüzünün rengi."),
    colorProp("shadeColor", "#4a7f9c", "Dumanın gölgede kalan yüzünün rengi."),
    colorProp("emberColor", "#ff8a4c", "Ucun, çevresindeki taze dumana vurduğu ışığın rengi."),
    numberProp("density", 1, [0.2, 3, 0.1], "Dumanın yoğunluğu: hafif bir pustan ağır bir buluta."),
    numberProp("size", 1, [0.5, 3, 0.1], "Duman sütununun kalınlığı."),
    numberProp(
      "rise",
      1,
      [-1, 4, 0.1],
      "Yükselme hızı. 0'da havada asılı kalır, eksi değerlerde aşağı çöker.",
    ),
    numberProp("swirl", 1, [0, 3, 0.1], "Dumanın ne kadar kıvrıldığı."),
    colorProp("background", "#0f2730", "Arka plan rengi."),
    interactiveDoc("İmleci ve dokunuşu izler. Kapalıyken duman kendi başına çizilir."),
  ],
};

export default item;

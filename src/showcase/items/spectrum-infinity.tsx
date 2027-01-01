import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "spectrum-infinity",
  title: "Spectrum Infinity",
  original: "Ses Dalgalı Sonsuzluk",
  exportName: "SpectrumInfinity",
  type: "Canvas",
  category: "Döngü",
  description:
    "Ses göstergesi gibi kısa çubuklardan oluşan bir sonsuzluk işareti. Gökkuşağı renginde bir enerji dalgası işaret boyunca dolaşır; geçtiği yerde çubuklar fırlar, uçlarındaki noktalar havada asılı kalıp yavaşça düşer.",
  hint: "İmleci ya da parmağını işaretin üzerinde gezdir: yakındaki çubuklar sana doğru sıçrar.",
  Component: lazy(() =>
    import("../../components/canvas/SpectrumInfinity").then((m) => ({
      default: m.SpectrumInfinity,
    })),
  ),
  props: [
    numberProp(
      "bars",
      200,
      [60, 320, 10],
      "İşaretteki toplam çubuk sayısı; küçük kutularda daha azı çizilir.",
    ),
    numberProp("leap", 1, [0.3, 1.5, 0.05], "Çubukların ne kadar yükseğe sıçradığı."),
    numberProp("pulses", 1, [1, 3, 1], "Aynı anda dolaşan enerji dalgası sayısı."),
    docProp(
      "colors",
      "readonly string[]",
      '["#d6ff3f", "#2bf5a0", "#19c8ff", "#6a6bff", "#e83dff", "#ff3d7f", "#ff9a3d"]',
      "Dalganın önünden kuyruğuna doğru renkler (2-8).",
    ),
    colorProp(
      "background",
      "#16041f",
      "Arka plan rengi. Koyu renkte çubuklar ışık gibi parlar, açık renkte mürekkep gibi görünür.",
    ),
    interactiveDoc("İmlece veya parmağa yakın çubuklar da sıçrar."),
  ],
};

export default item;

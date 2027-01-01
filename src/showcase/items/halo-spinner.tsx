import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem, selectProp, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "halo-spinner",
  title: "Halo Spinner",
  original: "Işık Halkalı Yükleyici",
  exportName: "HaloSpinner",
  type: "CSS",
  category: "Yükleyici",
  description:
    "Yumuşak gölgeli, kabartma bir karonun içinde dönen renk geçişli bir halka. Halkanın rengi karoya ve arkadaki kabartma duvara yayılır, duvardaki bloklar da merkezden dışarı doğru sırayla içeri çöker.",
  hint: "“theme” değerini “dark” yap: aynı yükleyici koyu duvarda neon gibi parlar.",
  Component: lazy(() =>
    import("../../components/loaders/HaloSpinner").then((m) => ({ default: m.HaloSpinner })),
  ),
  props: [
    docProp(
      "colors",
      "readonly string[]",
      '["#19d3ff", "#5a5cff", "#ff2fa8"]',
      "Halkaya dağılan renkler (1-6).",
    ),
    selectProp("theme", "light", ["light", "dark"], "Duvarın açık veya koyu görünümü."),
    numberProp("spill", 0.8, [0, 1, 0.05], "Halkanın karoya ve duvara ne kadar renk yaydığı."),
    boolProp("blocks", true, "Karonun çevresindeki kabartma blokları gösterir."),
    textProp("label", "Loading", "Ekran okuyucuya okunan metin; neyin yüklendiğini yaz."),
  ],
  shared: ["speed", "paused"],
};

export default item;

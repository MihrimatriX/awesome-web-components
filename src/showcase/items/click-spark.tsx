import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "click-spark",
  title: "Click Spark",
  original: "Tıklama Kıvılcımı",
  exportName: "ClickSpark",
  type: "DOM + Canvas",
  category: "İmleç",
  description:
    "Her tıklama ve dokunuş, olduğu yerde küçük bir kutlama başlatır: genişleyen bir halka, ışınlar ve savrulan konfeti. Kendi içeriğinin üzerine serilir, alttaki düğmeler ve bağlantılar çalışmaya devam eder.",
  hint: "Kutunun herhangi bir yerine veya düğmelere tıkla. Sonra variant ile diğer patlamaları dene.",
  Component: lazy(() =>
    import("../../components/cursor/ClickSpark").then((m) => ({ default: m.ClickSpark })),
  ),
  props: [
    selectProp(
      "variant",
      "party",
      ["party", "spark", "pulse", "confetti", "firework"],
      "Tıklamanın başlattığı patlama: kutlama, kıvılcım, halka dalgası, konfeti veya havai fişek.",
    ),
    docProp("colors", "string[]", '["#ff3d71", "#ffb300", …]', "Parçaların renkleri."),
    numberProp("size", 1, [0.4, 2.5, 0.1], "Patlamanın boyutu."),
    numberProp("amount", 1, [0.3, 3, 0.1], "Saçılan parça sayısı çarpanı."),
    boolProp(
      "autoPlay",
      true,
      "Biri gerçekten tıklayana kadar kendi kendine tıklar. Kendi içeriğini verdiğinde varsayılan olarak kapalıdır.",
    ),
    docProp(
      "background",
      "string",
      "—",
      "Arka plan; herhangi bir CSS background değeri. Kendi içeriğinde varsayılan olarak boştur.",
    ),
    docProp(
      "children",
      "ReactNode",
      "—",
      "Kıvılcımların üzerinde uçuştuğu içerik. Verilmezse küçük bir örnek sahne gösterilir.",
    ),
  ],
  shared: ["paused"],
};

export default item;

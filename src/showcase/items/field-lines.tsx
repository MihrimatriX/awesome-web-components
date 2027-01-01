import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "field-lines",
  title: "Field Lines",
  original: "Manyetik Alan Çizgileri",
  exportName: "FieldLines",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Topografya haritasını andıran onlarca ince çizgi yavaşça dalgalanır, imlecin çevresinden manyetik alan gibi kıvrılarak geçer. İmleç uzaklaşınca gerilmiş bir tel gibi yerine döner.",
  hint: "İmleci çizgilerin arasında gezdir, hızlı geçince nasıl geri fırladıklarına bak. Tıklayınca kutup bir an büyür.",
  Component: lazy(() =>
    import("../../components/canvas/FieldLines").then((m) => ({ default: m.FieldLines })),
  ),
  props: [
    selectProp(
      "mode",
      "repel",
      ["repel", "attract"],
      "Çizgiler imlecin çevresinden ayrılsın mı (repel), yoksa imleçte toplansın mı (attract).",
    ),
    colorProp("color", "#1f3350", "Çizgilerin rengi."),
    colorProp("accent", "#ea4b25", "Kutupların ve çevrelerinde kıvrılan çizgilerin rengi."),
    colorProp(
      "background",
      "#f3ecdd",
      "Arka plan rengi. Koyu bir renk ve açık renkli çizgilerle gece görünümü elde edilir.",
    ),
    numberProp(
      "gap",
      12,
      [6, 40, 1],
      "Orta boy bir kutuda çizgiler arasındaki uzaklık (piksel). Kutunun boyutuna göre hafifçe ölçeklenir.",
    ),
    numberProp(
      "radius",
      74,
      [20, 200, 2],
      "Orta boy bir kutuda imlecin altındaki kutbun yarıçapı (piksel).",
    ),
    numberProp("angle", -16, [-90, 90, 1], "Çizgilerin yönü (derece). 0 yataydır."),
    interactiveDoc("Kutup imleci izler ve tıklamaya tepki verir."),
  ],
};

export default item;

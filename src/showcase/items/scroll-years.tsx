import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "scroll-years",
  title: "Scroll Years",
  original: "Yıl Tamburu",
  exportName: "ScrollYears",
  type: "DOM",
  category: "Kaydırma",
  description:
    "Dev yıllar bir tamburun üstünde döner. Ortaya gelen yıl, soldan giren renk çizgileriyle satır satır boyanır; uzaklaşırken aynı şekilde silinir ve yalnızca dış çizgisi kalır. Her kaydırma bir yıla oturur.",
  hint: "Kutunun içinde kaydır, bir yıla tıkla ya da yukarı ve aşağı ok tuşlarını kullan.",
  Component: lazy(() =>
    import("../../components/scroll/ScrollYears").then((m) => ({ default: m.ScrollYears })),
  ),
  props: [
    docProp(
      "items",
      "(ScrollYearsItem | string)[]",
      "8 yıl",
      "Tamburdaki yazılar: label ve isteğe bağlı title, text. Düz metin dizisi de olur; o zaman tambur ortada durur.",
    ),
    docProp(
      "index",
      "number",
      "—",
      "Ortadaki öğeyi dışarıdan yönetmek için; onChange ile kullanılır.",
    ),
    docProp("defaultIndex", "number", "2", "Bileşen kendi durumunu tutarken başlangıçtaki öğe."),
    docProp(
      "onChange",
      "(index: number) => void",
      "—",
      "Ortaya yeni bir öğe gelince sırasıyla çağrılır.",
    ),
    colorProp("color", "#e9ff4f", "Ortadaki yazıyı dolduran renk."),
    colorProp("outlineColor", "#b3bcff", "Dış çizgilerin ve cetvelin rengi."),
    colorProp("backgroundColor", "#2431d6", "Arka plan rengi."),
    boolProp("autoPlay", true, "Kullanıcı dokunana kadar kendi kendine döner."),
  ],
  shared: ["paused"],
};

export default item;

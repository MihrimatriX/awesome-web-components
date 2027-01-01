import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "focus-menu",
  title: "Focus Menu",
  original: "Odak Menüsü",
  exportName: "FocusMenu",
  type: "DOM",
  category: "Menü",
  description:
    "Yatay bir ışık imleci izleyerek satırların üstünde gezer. Işığın durduğu satır netleşir, büyür ve arkasındaki iki renkli kopyayla üç boyutlu görünür; diğerleri uzaklaştıkça bulanıklaşıp söner.",
  hint: "İmleci yukarı aşağı ve sağa sola gezdir, sonra bir satıra tıkla. Klavyede yukarı ve aşağı oklar çalışır.",
  Component: lazy(() =>
    import("../../components/navigation/FocusMenu").then((m) => ({ default: m.FocusMenu })),
  ),
  props: [
    docProp(
      "items",
      "(string | FocusMenuItem)[]",
      "6 örnek satır",
      "Satırlar: düz metin ya da label ve href içeren nesneler.",
    ),
    numberProp("defaultActive", 0, [0, 5, 1], "Işığın başladığı satır."),
    docProp(
      "onActiveChange",
      "(index: number) => void",
      "—",
      "Işık başka bir satıra geçince çağrılır.",
    ),
    docProp(
      "onSelect",
      "(item: FocusMenuItem, index: number) => void",
      "—",
      "Bir satıra tıklanınca çağrılır.",
    ),
    colorProp("color", "#f6f8ff", "Yazı rengi."),
    docProp(
      "colors",
      "[string, string]",
      '["#ff2e6e", "#1a9dff"]',
      "Seçili satırın arkasındaki iki kopyanın rengi; önce yakındaki.",
    ),
    colorProp("light", "#5b7cff", "Işığın rengi."),
    colorProp("background", "#0a0c16", "Zemin rengi."),
    boolProp("autoPlay", true, "Menü kullanılana kadar ışığı satırlarda kendiliğinden gezdirir."),
  ],
  shared: ["paused"],
};

export default item;

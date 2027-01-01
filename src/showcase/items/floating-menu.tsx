import { lazy } from "react";
import { boolProp, docProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "floating-menu",
  title: "Floating Menu",
  original: "Yüzen Menü",
  exportName: "FloatingMenu",
  type: "CSS",
  category: "Menü",
  description:
    "Pastel bir zeminde süzülen ince beyaz ikon çubukları. Üzerine gelinen ikon yana doğru renkli bir kapsüle açılıp adını gösterir, komşuları hafifçe yer açar.",
  hint: "İkonların üzerinde gezin, birini seçmek için tıkla. Klavyede yukarı ve aşağı oklar da çalışır.",
  Component: lazy(() =>
    import("../../components/navigation/FloatingMenu").then((m) => ({ default: m.FloatingMenu })),
  ),
  props: [
    docProp(
      "pills",
      "FloatingMenuPill[]",
      "3 örnek çubuk",
      "Soldan sağa çubuklar. Her birinde label ve items bulunur; öğeler label, icon ve isteğe bağlı id, color, href alır.",
    ),
    docProp(
      "value",
      "string[]",
      "—",
      "Seçimi dışarıdan yönetirken her çubukta seçili öğenin kimliği, çubuklarla aynı sırada.",
    ),
    docProp("defaultValue", "string[]", "ilk öğeler", "Başlangıçta seçili öğelerin kimlikleri."),
    docProp(
      "onValueChange",
      "(value: string[]) => void",
      "—",
      "Bir seçim değişince bütün çubukların seçili kimlikleriyle çağrılır.",
    ),
    docProp(
      "onSelect",
      "(item: FloatingMenuItem, pill: number) => void",
      "—",
      "Bir öğeye basılınca öğe ve çubuğunun 0'dan başlayan sırası ile çağrılır.",
    ),
    selectProp("side", "right", ["right", "left"], "Kapsüllerin açıldığı yön."),
    docProp(
      "background",
      "string",
      "pastel gradyan",
      'Herhangi bir CSS background değeri ya da çubukları kendi sayfanın üzerinde yüzdürmek için "transparent".',
    ),
    boolProp(
      "autoPlay",
      false,
      "Kullanıcı dokunana ya da odaklanana kadar seçimi sırayla değiştirir.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, selectProp, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "menu-toggle",
  title: "Menu Toggle",
  original: "Dönüşen Menü Düğmesi",
  exportName: "MenuToggle",
  type: "CSS",
  category: "Menü",
  description:
    "Çizgileri kapatma işaretine dönüşen menü düğmeleri. Altı farklı geçiş var: çizgiler yığılıp sıçrar, savrulur, oka dönüşür ya da çarpının çevresinde tam bir halka çizer.",
  hint: "Düğmelere tıkla. variant ile tek bir düğme seçersen altında açılan menüsü de gelir; Esc onu kapatır.",
  Component: lazy(() =>
    import("../../components/navigation/MenuToggle").then((m) => ({ default: m.MenuToggle })),
  ),
  props: [
    selectProp(
      "variant",
      "all",
      ["all", "slant", "collapse", "spin", "arrow", "grid", "orbit"],
      "Dönüşümün türü. all altısını yan yana gösterir, diğerleri menüsüyle birlikte tek düğme çizer.",
    ),
    docProp("open", "boolean", "—", "Açık olma durumunu dışarıdan yönetmek için."),
    boolProp("defaultOpen", false, "Başlangıçta açık gelir."),
    docProp(
      "onOpenChange",
      "(open: boolean, variant: MenuToggleVariant) => void",
      "—",
      "Kullanıcı bir düğmeyi açınca ya da kapatınca çağrılır.",
    ),
    docProp(
      "links",
      "MenuToggleLink[]",
      "4 örnek bağlantı",
      "Tek düğmenin menüsü: label ve isteğe bağlı href, icon. Boş dizi verilirse yalnızca düğme çizilir.",
    ),
    docProp(
      "onSelect",
      "(link: MenuToggleLink, index: number) => void",
      "—",
      "Menüden bir satır seçilince çağrılır, ardından menü kapanır.",
    ),
    textProp("label", "Menu", "Düğmenin erişilebilir adı, menünün başlığında da yazar."),
    textProp("closeLabel", "Close", "Menü açıkken başlıkta yazan söz."),
    colorProp("color", "#1a1330", "Çizgilerin ve menü panelinin rengi."),
    docProp("colors", "string[]", "6 canlı renk", "Türlerin zemin renkleri, sırayla kullanılır."),
    boolProp("autoPlay", false, "Kullanıcı gelene kadar düğmeleri kendiliğinden açıp kapatır."),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

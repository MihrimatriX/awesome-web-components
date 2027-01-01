import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "sidebar-tabs",
  title: "Sidebar Tabs",
  original: "Kenar Çubuğu Sekmeleri",
  exportName: "SidebarTabs",
  type: "CSS",
  category: "Menü",
  description:
    "Hap biçimli dikey bir ikon çubuğu. Açık sekmenin beyaz diski çubuğu dışa kıvrılan bir oyukla ısırır, sekmeler arasında kayar ve yandaki panel içeriği aynı yönde akıtır.",
  hint: "İkonlara tıkla ya da çubuğa odaklanıp yukarı ve aşağı ok tuşlarını kullan.",
  Component: lazy(() =>
    import("../../components/navigation/SidebarTabs").then((m) => ({ default: m.SidebarTabs })),
  ),
  props: [
    docProp(
      "items",
      "SidebarTabsItem[]",
      "5 örnek sekme",
      "Sekmeler: label, icon ve isteğe bağlı id, title, text, content. id yoksa label kullanılır; her sekmede farklı olmalı.",
    ),
    docProp("value", "string", "—", "Açık sekmeyi dışarıdan yönetirken onun kimliği."),
    docProp("defaultValue", "string", "ilk sekme", "Başlangıçta açık olan sekmenin kimliği."),
    docProp(
      "onValueChange",
      "(value: string) => void",
      "—",
      "Yeni bir sekme açılınca kimliğiyle çağrılır.",
    ),
    colorProp("color", "#1f7bff", "Çubuğun ve vurguların rengi."),
    colorProp("surface", "#ffffff", "Kayan diskin ve panelin rengi."),
    colorProp("textColor", "#12263a", "Panel metninin rengi."),
    colorProp("background", "#14303f", "Çubuğun ve panelin arkasındaki renk."),
    selectProp("side", "left", ["left", "right"], "Çubuğun panelin hangi yanında duracağı."),
    boolProp(
      "autoPlay",
      false,
      "Kullanıcı dokunana ya da odaklanana kadar sekmeleri sırayla gezdirir.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "spotlight-tabs",
  title: "Spotlight Tabs",
  original: "Spot Işıklı Sekmeler",
  exportName: "SpotlightTabs",
  type: "CSS",
  category: "Menü",
  description:
    "Koyu camdan bir sekme çubuğu. Üst kenardaki küçük lamba açık sekmeye kayar, ışık konisi arkasından salınarak gelir ve üzerinden geçtiği her ikonu aydınlatır.",
  hint: "Bir ikona tıkla ya da çubuğa odaklanıp sol ve sağ ok tuşlarını kullan.",
  Component: lazy(() =>
    import("../../components/navigation/SpotlightTabs").then((m) => ({ default: m.SpotlightTabs })),
  ),
  props: [
    docProp(
      "items",
      "SpotlightTabsItem[]",
      "5 örnek sekme",
      "Sekmeler: label, icon ve isteğe bağlı id, content. id yoksa label kullanılır; her sekmede farklı olmalı. Hiçbirinde content yoksa yalnızca çubuk çizilir.",
    ),
    docProp("value", "string", "—", "Açık sekmeyi dışarıdan yönetirken onun kimliği."),
    docProp("defaultValue", "string", "ilk sekme", "Başlangıçta açık olan sekmenin kimliği."),
    docProp(
      "onValueChange",
      "(value: string) => void",
      "—",
      "Yeni bir sekme açılınca kimliğiyle çağrılır.",
    ),
    colorProp("color", "#e9f4ff", "Işığın rengi."),
    colorProp("background", "#0d1d27", "Çubuğun arkasındaki karanlık odanın rengi."),
    boolProp("labels", false, "İkonların altına sekme adlarını yazar."),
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

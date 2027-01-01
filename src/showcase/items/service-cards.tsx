import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "service-cards",
  title: "Service Cards",
  original: "Hizmet Kartları",
  exportName: "ServiceCards",
  type: "CSS",
  category: "Kart",
  description:
    "İkon ve başlıktan açıklama ile butona açılan koyu hizmet kartları. Kart açılırken köşelerdeki iki renkli çizgi kenar boyunca koşup karşı köşeye geçer.",
  hint: "Bir kartın üzerine gel, dokun ya da Tab tuşuyla kartlar arasında dolaş.",
  Component: lazy(() =>
    import("../../components/cards/ServiceCards").then((m) => ({ default: m.ServiceCards })),
  ),
  props: [
    colorProp("accent", "#ff4d6d", "Birinci köşe çizgisinin rengi."),
    colorProp("accentAlt", "#2ee6c5", "İkinci köşe çizgisinin ve butonun rengi."),
    boolProp("autoPlay", true, "Kimse kullanmadığı sürece kartları sırayla açar."),
    docProp(
      "items",
      "ServiceCardItem[]",
      "Design, Development, Launch",
      "Kartlar: title, text, icon, action (buton yazısı) ve href.",
    ),
    docProp(
      "openIndex",
      "number | null",
      "—",
      "Açık kartın sırası (kontrollü kullanım). Verildiğinde autoPlay kapanır.",
    ),
    docProp(
      "defaultOpenIndex",
      "number | null",
      "1",
      "Başlangıçta açık olan kart. autoPlay kapalıysa varsayılan olarak hepsi kapalıdır.",
    ),
    docProp(
      "onOpenIndexChange",
      "(index: number | null) => void",
      "—",
      "Açık kart değişince çalışır.",
    ),
    docProp(
      "onSelect",
      "(item: ServiceCardItem, index: number) => void",
      "—",
      "Kartın butonuna basılınca çalışır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

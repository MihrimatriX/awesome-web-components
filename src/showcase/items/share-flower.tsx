import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "share-flower",
  title: "Share Flower",
  original: "Paylaşım Çiçeği",
  exportName: "ShareFlower",
  type: "CSS",
  category: "Menü",
  description:
    "Buzlu camdan bir paylaş düğmesi. Basınca altındaki tomurcuk dönerek açılır ve yuvarlak ikonlardan bir çiçek olur; üstüne gelinen yaprağın adı camın içinde yazar.",
  hint: "Ortadaki düğmeye bas, sonra bir yaprak seç. Klavyede ok tuşları yapraklar arasında gezer, Esc çiçeği kapatır.",
  Component: lazy(() =>
    import("../../components/navigation/ShareFlower").then((m) => ({ default: m.ShareFlower })),
  ),
  props: [
    docProp(
      "items",
      "ShareFlowerItem[]",
      "6 örnek yaprak",
      "Yapraklar: label, icon ve isteğe bağlı color, href. Üç ile sekiz arası en iyi görünür.",
    ),
    docProp(
      "onSelect",
      "(item: ShareFlowerItem, index: number) => void",
      "—",
      "Bir yaprak seçilince çağrılır, ardından çiçek kapanır. Paylaşma işini burada sen yaparsın.",
    ),
    docProp("open", "boolean", "—", "Açık olma durumunu dışarıdan yönetmek için."),
    boolProp("defaultOpen", false, "Başlangıçta açık gelir."),
    docProp(
      "onOpenChange",
      "(open: boolean) => void",
      "—",
      "Kullanıcı çiçeği açınca ya da kapatınca çağrılır.",
    ),
    textProp("label", "Share", "Ortadaki düğmenin erişilebilir adı."),
    docProp("colors", "string[]", "6 canlı renk", "Yaprak renkleri, sırayla kullanılır."),
    colorProp("background", "#dcd3fb", "Zeminin ana rengi."),
    boolProp("autoPlay", false, "Kullanıcı gelene kadar kendiliğinden açılıp kapanır."),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

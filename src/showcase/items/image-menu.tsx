import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "image-menu",
  title: "Image Menu",
  original: "Resimli Menü",
  exportName: "ImageMenu",
  type: "DOM",
  category: "Menü",
  description:
    "Büyük yazılı bir menü; üstüne gelinen kelime netleşir ve resmi ortaya çıkar. Split görünümünde resimler yandaki panelde eğik bir çizgiyle birbirinin üstüne kayar, follow görünümünde resim imleci kovalar ve altından geçtiği çizgisel harfleri dolu beyaza çevirir.",
  hint: "Kelimelerin üstünde gezin. Follow görünümünde imleci hızlı oynatınca resim hareket yönüne yatar. Klavyede yukarı ve aşağı oklar çalışır.",
  Component: lazy(() =>
    import("../../components/navigation/ImageMenu").then((m) => ({ default: m.ImageMenu })),
  ),
  props: [
    docProp(
      "items",
      "ImageMenuItem[]",
      "6 çizim manzara",
      "Kelimeler ve resimleri: label, image ve isteğe bağlı text, href. Üç ile sekiz arası en iyi görünür.",
    ),
    selectProp(
      "variant",
      "split",
      ["split", "follow"],
      "split: resimler yandaki panelde. follow: resim imleci izler.",
    ),
    numberProp("defaultActive", 0, [0, 5, 1], "Başlangıçta seçili gelen kelimenin sırası."),
    docProp(
      "onActiveChange",
      "(index: number) => void",
      "—",
      "Başka bir kelimenin üstüne gelinince, dokununca ya da odaklanınca çağrılır.",
    ),
    docProp(
      "onSelect",
      "(item: ImageMenuItem, index: number) => void",
      "—",
      "Bir kelimeye tıklanınca çağrılır.",
    ),
    docProp("color", "string", "görünüme göre", "Kelimelerin rengi."),
    colorProp(
      "accent",
      "#e2492a",
      "Split görünümünde seçili kelimenin önündeki çizginin, follow görünümünde seçili dış çizginin rengi. Verilmezse follow için sarı kullanılır.",
    ),
    docProp("background", "string", "görünüme göre", "Zemin rengi."),
    boolProp("autoPlay", true, "Menü kullanılana kadar kelimeleri kendiliğinden gezer."),
  ],
  shared: ["paused"],
};

export default item;

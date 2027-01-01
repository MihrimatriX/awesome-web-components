import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "radial-menu",
  title: "Radial Menu",
  original: "Dairesel Menü",
  exportName: "RadialMenu",
  type: "CSS",
  category: "Menü",
  description:
    "Artı düğmesine basınca ikonlar arkalarında renkli bir iz bırakarak sarmal çizer ve beyaz bir halkaya yerleşir. Üstüne gelinen ikon kendi renginde parlar, adı halkanın kenarında kıvrılarak yazar.",
  hint: "Ortadaki artıya bas, sonra bir ikon seç. Klavyede ok tuşları halkada dolaşır, Esc menüyü kapatır.",
  Component: lazy(() =>
    import("../../components/navigation/RadialMenu").then((m) => ({ default: m.RadialMenu })),
  ),
  props: [
    docProp(
      "items",
      "RadialMenuItem[]",
      "8 örnek öğe",
      "Menü öğeleri: label, icon ve isteğe bağlı color, href. Dört ile on arası en iyi görünür.",
    ),
    docProp(
      "onSelect",
      "(item: RadialMenuItem, index: number) => void",
      "—",
      "Bir öğe seçilince çağrılır, ardından menü kapanır.",
    ),
    docProp("open", "boolean", "—", "Açık olma durumunu dışarıdan yönetmek için."),
    boolProp("defaultOpen", false, "Başlangıçta açık gelir."),
    docProp(
      "onOpenChange",
      "(open: boolean) => void",
      "—",
      "Kullanıcı menüyü açınca ya da kapatınca çağrılır.",
    ),
    textProp("label", "Menu", "Artı düğmesinin erişilebilir adı."),
    docProp("colors", "string[]", "8 canlı renk", "Parlama renkleri, sırayla kullanılır."),
    colorProp("background", "#ffd9c4", "Zeminin ana rengi."),
    numberProp(
      "twist",
      230,
      [0, 540, 10],
      "İkonların çıkarken merkezin çevresinde kaç derece döneceği. 0 olunca düz çıkarlar.",
    ),
    boolProp("autoPlay", false, "Kullanıcı gelene kadar kendiliğinden açılıp kapanır."),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

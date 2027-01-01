import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "expanding-gallery",
  title: "Expanding Gallery",
  original: "Genişleyen Galeri",
  exportName: "ExpandingGallery",
  type: "CSS",
  category: "Görsel",
  description:
    "Farklı yükseklikte duran ince, gri resim dilimleri. Seçilen dilim genişleyip renklenir ve başlığını gösterir, ötekiler ona yer açar; açık resmin rengi arkadaki duvara yansır.",
  hint: "Bir dilimin üzerine gel, dokun ya da Tab ve ok tuşlarıyla gez. Uzun kutuda dilimler üst üste dizilir.",
  Component: lazy(() =>
    import("../../components/images/ExpandingGallery").then((m) => ({
      default: m.ExpandingGallery,
    })),
  ),
  props: [
    docProp(
      "images",
      "ExpandingGalleryImage[]",
      "6 hazır manzara",
      "Resimler: src, alt, title, text ve href.",
    ),
    docProp(
      "value",
      "number",
      "—",
      "Açık resmi dışarıdan yönetmek için sıra numarası; -1 hepsini kapatır.",
    ),
    docProp("defaultValue", "number", "1", "Başlangıçta açık duran resim; -1 ise hiçbiri."),
    docProp("onValueChange", "(index: number) => void", "—", "Başka bir resim açılınca çağrılır."),
    colorProp("accent", "#ffc24b", "Sayacın ve odak çerçevesinin rengi."),
    colorProp("backdrop", "#0b0d10", "Arkadaki duvarın rengi."),
    boolProp("autoPlay", true, "Ziyaretçi dokunana kadar resimleri sırayla açar."),
    docProp(
      "onSelect",
      "(image, index) => void",
      "—",
      "Açık resme tıklanınca ya da Enter'a basılınca çağrılır. Dokunmatik ekranda ilk dokunuş yalnızca açar.",
    ),
  ],
  shared: ["paused"],
};

export default item;

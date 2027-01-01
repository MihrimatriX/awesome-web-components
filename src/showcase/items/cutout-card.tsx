import { lazy } from "react";
import { ICON_NAMES } from "../../components/core/icons";
import {
  boolProp,
  colorProp,
  docProp,
  numberProp,
  type ShowcaseItem,
  selectProp,
  textProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "cutout-card",
  title: "Cutout Card",
  original: "Oyuk Köşeli Kart",
  exportName: "CutoutCard",
  type: "SVG",
  category: "Kart",
  description:
    "Köşeleri içe doğru yumuşak kavislerle oyulmuş bir resim kartı: bir oyukta etiket, diğerinde yuvarlak düğme durur. Oyuklar gerçekten saydamdır, bu yüzden kart her zeminde kusursuz görünür ve üstteki oyuk etiketin uzunluğuna göre genişler.",
  hint: "Kartın üzerine gel: resim yaklaşır, düğmenin içi beyazlar ve ok döner.",
  Component: lazy(() =>
    import("../../components/cards/CutoutCard").then((m) => ({ default: m.CutoutCard })),
  ),
  props: [
    textProp("title", "Sunset over the canyon", "Resmin altındaki başlık."),
    textProp(
      "text",
      "Two slow days on the rim road, with the best light last.",
      "Başlığın altındaki satır. Küçük kutularda gizlenir.",
    ),
    textProp(
      "badge",
      "Weekend trip",
      "Üst oyuktaki etiket. Oyuk metne göre genişler; boş bırakılırsa kapanır.",
    ),
    selectProp("icon", "arrowRight", ICON_NAMES, "Yuvarlak düğmenin simgesi."),
    colorProp("accentColor", "#f0592b", "Düğmenin ve etiketteki noktanın rengi."),
    numberProp("radius", 1.7, [0, 3, 0.1], "Kart köşelerinin yuvarlaklığı; 0 keskin köşe verir."),
    boolProp(
      "backdrop",
      true,
      "Kartın arkasını resmin bulanık bir kopyasıyla doldurur. Kapalıyken zemin saydamdır.",
    ),
    docProp("image", "string", "yerleşik manzara", "Kartın resmi: URL veya data URI."),
    docProp("imageAlt", "string", "—", "Resmin ekran okuyucular için açıklaması."),
    docProp("actionLabel", "string", '"Open: <title>"', "Düğmenin erişilebilir adı."),
    docProp("href", "string", "—", "Verilirse düğme bağlantıya dönüşür."),
    docProp(
      "onAction",
      "(event: MouseEvent) => void",
      "—",
      "Kartın herhangi bir yerine tıklanınca çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "glass-fan-cards",
  title: "Glass Fan Cards",
  original: "Cam Yelpaze Kartlar",
  exportName: "GlassFanCards",
  type: "CSS",
  category: "Kart",
  description:
    "Yelpaze gibi üst üste duran buzlu cam kartlar, yaylanarak düz bir sıraya açılır. Her kartın kendi rengi, simgesi ve parıltısı vardır; dar ve uzun kutularda kartlar alt alta dizilir.",
  hint: "Kartların üzerine gel, dokun ya da Tab tuşuyla odaklan; açılınca tek tek gez.",
  Component: lazy(() =>
    import("../../components/cards/GlassFanCards").then((m) => ({ default: m.GlassFanCards })),
  ),
  props: [
    docProp(
      "items",
      "GlassFanItem[]",
      "3 kart",
      "Kartlar: title, isteğe bağlı text, icon (simge adı ya da kendi öğen), color ve href.",
    ),
    numberProp("angle", 15, [0, 30, 1], "Kapalı yelpazede iki kart arasındaki açı (derece)."),
    numberProp("blur", 14, [0, 40, 1], "Camın buzlanma miktarı (piksel)."),
    colorProp("background", "#0b1c2e", "Kartların arkasındaki renk."),
    docProp("open", "boolean", "—", "Yelpazeyi dışarıdan yönetir: true sıra, false yelpaze."),
    boolProp("defaultOpen", false, "Açık sıra halinde başlar; open verilirse yok sayılır."),
    boolProp("autoPlay", true, "Biri dokunana kadar kendi kendine açılıp kapanır."),
    docProp(
      "onOpenChange",
      "(open: boolean) => void",
      "—",
      "İmleç, dokunma ya da odak yelpazeyi açıp kapattığında çağrılır.",
    ),
    docProp(
      "onSelect",
      "(item, index) => void",
      "—",
      "Bir kart seçildiğinde çağrılır. Dokunmatik ekranda ilk dokunuş yalnızca yelpazeyi açar.",
    ),
  ],
  shared: ["paused"],
};

export default item;

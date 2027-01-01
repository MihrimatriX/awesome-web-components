import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "polaroid-cards",
  title: "Polaroid Cards",
  original: "Şipşak Fotoğraf Kartları",
  exportName: "PolaroidCards",
  type: "CSS",
  category: "Kart",
  description:
    "Yeşil fona bantlanmış, hafif eğri duran şipşak fotoğraflar. Üzerine gelinen kart düzelip öne çıkar; fotoğraf yukarı kayar ve altından yazıyla düğme görünür.",
  hint: "Bir kartın üzerine gel, dokun ya da Tab tuşuyla düğmeler arasında gez.",
  Component: lazy(() =>
    import("../../components/cards/PolaroidCards").then((m) => ({ default: m.PolaroidCards })),
  ),
  props: [
    docProp(
      "cards",
      "PolaroidCard[]",
      "3 örnek kart",
      "Kartlar: image, alt, title, text, action (düğme yazısı) ve href.",
    ),
    colorProp("accent", "#14713d", "Düğme rengi. Yazısı beyaz olduğu için koyu bir renk seç."),
    colorProp("backdrop", "#7fd069", "Fon rengi; açık ve koyu tonları bundan türetilir."),
    numberProp("tilt", 6, [0, 12, 0.5], "Duran fotoğrafların en fazla kaç derece eğri duracağı."),
    boolProp("autoPlay", true, "Ziyaretçi dokunana kadar kartları sırayla açar."),
    docProp("onSelect", "(card, index) => void", "—", "Bir kartın düğmesine basılınca çağrılır."),
  ],
  shared: ["paused"],
};

export default item;

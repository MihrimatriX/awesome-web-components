import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "flip-cards",
  title: "Flip Cards",
  original: "Dönen Kartlar",
  exportName: "FlipCards",
  type: "CSS",
  category: "Kart",
  description:
    "Ön yüzünde büyük bir simge taşıyan renkli kartlar üç boyutlu dönüp başlığı, yazıyı ve düğmeyi gösterir. Dönüş yönü imlecin geldiği kenara göre değişir; gizli yüzdeki düğme odak almaz.",
  hint: "Üzerine gel, dokun ya da Tab ile seçip Enter'a bas. Esc kartı geri çevirir.",
  Component: lazy(() =>
    import("../../components/cards/FlipCards").then((m) => ({ default: m.FlipCards })),
  ),
  props: [
    docProp(
      "cards",
      "FlipCard[]",
      "3 örnek kart",
      "Kartlar: title, text, icon (hazır simge adı ya da kendi öğen), color, action ve href.",
    ),
    colorProp("backdrop", "#ece8df", "Kartların arkasındaki yüzeyin rengi."),
    boolProp("autoPlay", true, "Ziyaretçi dokunana kadar kartları sırayla çevirir."),
    docProp(
      "onSelect",
      "(card, index) => void",
      "—",
      "Kartın arkasındaki düğmeye basılınca çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

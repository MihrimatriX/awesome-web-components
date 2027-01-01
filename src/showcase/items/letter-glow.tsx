import { lazy } from "react";
import {
  colorProp,
  docProp,
  interactiveDoc,
  numberProp,
  type ShowcaseItem,
  textProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "letter-glow",
  title: "Letter Glow",
  original: "Parlayan Harfler",
  exportName: "LetterGlow",
  type: "Canvas",
  category: "İmleç",
  description:
    "Sönük, rastgele harflerle dolu bir sayfa. İmlecin yakınındaki harfler kalkıp dağılır ve parlar; aralarına gizlenmiş cümle ise yerinde durup altın renginde ortaya çıkar.",
  hint: "İmleci ortadaki satırların üzerinden geçirip cümleyi bul. Tıklayınca bir dalga yayılır.",
  Component: lazy(() =>
    import("../../components/cursor/LetterGlow").then((m) => ({ default: m.LetterGlow })),
  ),
  props: [
    textProp(
      "message",
      "SOME WORDS ONLY APPEAR WHEN YOU COME CLOSE",
      "Gizli cümle. Kutuya sığacak kadar satıra bölünür.",
    ),
    colorProp("color", "#2fe6d6", "Harflerin ve ışıklarının rengi."),
    colorProp("messageColor", "#ffc95c", "Gizli cümlenin yandığı renk."),
    numberProp(
      "size",
      30,
      [14, 60, 1],
      "Orta boy bir kutudaki harf boyu (piksel). Küçük kutularda harfler de küçülür.",
    ),
    numberProp("reach", 5.5, [2, 14, 0.5], "İmlecin kaç harf öteye etki ettiği."),
    numberProp("hold", 5, [1, 20, 0.5], "Bulunan bir harfin kaç saniye yanık kaldığı."),
    colorProp("background", "#07141c", "Sayfanın rengi."),
    interactiveDoc("Harfler imlece ve tıklamaya tepki verir."),
    docProp("onReveal", "() => void", "—", "Ziyaretçi bütün cümleyi aynı anda yakınca çağrılır."),
  ],
};

export default item;

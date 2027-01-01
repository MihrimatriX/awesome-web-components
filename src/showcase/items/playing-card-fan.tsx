import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "playing-card-fan",
  title: "Playing Card Fan",
  original: "İskambil Yelpazesi",
  exportName: "PlayingCardFan",
  type: "CSS",
  category: "Kart",
  description:
    "Elde yelpaze gibi açılmış renkli oyun kartları. Üzerine gelinen kart yükselir, komşuları yana açılır; tıklanan kart kendi etrafında dönerek masanın ortasına konur. Sayılar ve şekiller özgün çizimdir.",
  hint: "Kartların üzerinde gezin, birine tıkla, sonra desteyi karıştır. Klavyede ok tuşları ve Enter çalışır, Esc kartı geri alır.",
  Component: lazy(() =>
    import("../../components/cards/PlayingCardFan").then((m) => ({ default: m.PlayingCardFan })),
  ),
  props: [
    docProp(
      "cards",
      "PlayingCard[]",
      "8 kart",
      "Kartlar, soldan sağa: label, isteğe bağlı color, shape (eclipse, moons, trefoil, petals, flower, cube, sun, compass), ink ve name.",
    ),
    numberProp("spread", 62, [10, 100, 1], "İlk ve son kart arasındaki açı (derece)."),
    colorProp("background", "#10644f", "Masanın rengi."),
    boolProp("shuffleButton", true, "Karıştırma düğmesini gösterir."),
    boolProp("autoPlay", true, "Biri dokunana kadar kendi kendine bir el oynar."),
    docProp("dealt", "number | null", "—", "Masanın ortasındaki kartı dışarıdan yönetir."),
    docProp("defaultDealt", "number | null", "null", "Başlangıçta masanın ortasında duran kart."),
    docProp(
      "onDealtChange",
      "(index: number | null) => void",
      "—",
      "Kart masaya konduğunda sırasıyla, geri alındığında null ile çağrılır.",
    ),
    docProp(
      "onShuffle",
      "(order: number[]) => void",
      "—",
      "Karıştırmadan sonra kartların yeni sırasıyla çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

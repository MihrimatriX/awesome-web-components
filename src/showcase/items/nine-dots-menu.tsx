import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "nine-dots-menu",
  title: "Nine Dots Menu",
  original: "Dokuz Nokta Menüsü",
  exportName: "NineDotsMenu",
  type: "CSS",
  category: "Menü",
  description:
    "Dokuz renkli nokta açılınca neon çerçeveli dokuz kutuya dönüşür; her nokta büyüyüp kendi kutusu olur. Üstüne gelinen kutu rengiyle dolar, tahta ona doğru eğilir ve ışığı arkaya vurur.",
  hint: "Noktalara bas, sonra bir kutu seç; noktalar kısa süre seçtiğin renge döner. Ok tuşları tahtada dört yöne gezer, Esc kapatır.",
  Component: lazy(() =>
    import("../../components/navigation/NineDotsMenu").then((m) => ({ default: m.NineDotsMenu })),
  ),
  props: [
    docProp(
      "items",
      "NineDotsMenuItem[]",
      "8 örnek kutu",
      "En çok sekiz kutu: label, icon ve isteğe bağlı color, href. Ortadaki dokuzuncu kutu menüyü kapatır, boş yerler küçük nokta olarak kalır.",
    ),
    docProp(
      "onSelect",
      "(item: NineDotsMenuItem, index: number) => void",
      "—",
      "Bir kutu seçilince çağrılır, ardından menü noktalara geri toplanır.",
    ),
    docProp("open", "boolean", "—", "Açık olma durumunu dışarıdan yönetmek için."),
    boolProp("defaultOpen", false, "Başlangıçta açık gelir."),
    docProp(
      "onOpenChange",
      "(open: boolean) => void",
      "—",
      "Kullanıcı menüyü açınca ya da kapatınca çağrılır.",
    ),
    textProp("label", "Apps", "Noktalardan oluşan düğmenin erişilebilir adı."),
    docProp("colors", "string[]", "8 neon renk", "Nokta ve kutu renkleri, sırayla kullanılır."),
    colorProp("background", "#1c1438", "Zeminin ana rengi."),
    boolProp("autoPlay", false, "Kullanıcı gelene kadar kendiliğinden açılıp kapanır."),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

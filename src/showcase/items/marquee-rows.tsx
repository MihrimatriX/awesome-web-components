import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "marquee-rows",
  title: "Marquee Rows",
  original: "Akan Etiket Şeritleri",
  exportName: "MarqueeRows",
  type: "CSS",
  category: "Slider",
  description:
    "Etiket ve resim satırları ters yönlerde, hiç kesilmeden akar. Üzerine gelinen satır durur, seçilen öğe renklenir; satırlar kutunun her genişliğinde dikişsiz döner.",
  hint: "İmleci bir etiketin ya da resmin üzerine getir; dokunmatik ekranda dokun. Tab ile odaklanıp ok tuşlarıyla öğeler arasında gezebilirsin.",
  Component: lazy(() =>
    import("../../components/sliders/MarqueeRows").then((m) => ({ default: m.MarqueeRows })),
  ),
  props: [
    docProp(
      "rows",
      "MarqueeRow[]",
      "3 etiket, 2 resim satırı",
      "Yukarıdan aşağıya satırlar: items (yazı; label, icon, href alan etiket; src alan resim ya da kendi bileşenin) ve isteğe bağlı size, direction, pace.",
    ),
    colorProp("background", "#ffd43b", "Arka plan rengi."),
    colorProp("inkColor", "#17130a", "Etiketlerin, çerçevelerin ve yazıların rengi."),
    colorProp("accentColor", "#ff3d5a", "Öne çıkan etiketin dolgusu, öne çıkan resmin çerçevesi."),
    numberProp(
      "fade",
      9,
      [0, 40, 1],
      "Kenarlardaki solmanın genişliği, kutunun yüzdesi olarak. 0 solmayı kapatır.",
    ),
    boolProp("monochrome", true, "Resimler öne çıkana kadar siyah beyaz durur."),
    boolProp(
      "autoHighlight",
      true,
      "Kimse dokunmadıkça ara sıra geçen bir öğeyi kendiliğinden öne çıkarır.",
    ),
    docProp(
      "onSelect",
      "(item: MarqueeItem, row: number, index: number) => void",
      "—",
      "Bir öğeye tıklanınca ya da Enter ile seçilince çağrılır; verilirse öğeler düğmeye dönüşür.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

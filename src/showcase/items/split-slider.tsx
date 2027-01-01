import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "split-slider",
  title: "Split Slider",
  original: "Bölünen Slider",
  exportName: "SplitSlider",
  type: "CSS",
  category: "Slider",
  description:
    "Her slayt ikiye bölünmüş gelir: resim yukarıdan, yazı aşağıdan kayarak ortada buluşur. Önceki slaytlar arkada üst üste yığılır, sahnenin rengi de slaytla birlikte değişir.",
  hint: "Okları ya da çizgileri kullan, sağa sola kaydır. Klavyede sol ve sağ ok tuşları da çalışır.",
  Component: lazy(() =>
    import("../../components/sliders/SplitSlider").then((m) => ({ default: m.SplitSlider })),
  ),
  props: [
    docProp(
      "items",
      "SplitSliderItem[]",
      "6 çizim yer",
      "Slaytlar: src ve isteğe bağlı alt, title, text, color (sahnenin rengi), href, linkLabel.",
    ),
    docProp(
      "index",
      "number",
      "—",
      "Öndeki slaytı dışarıdan yönetmek için; onIndexChange ile kullanılır.",
    ),
    docProp("defaultIndex", "number", "0", "Bileşen kendi durumunu tutarken ilk slayt."),
    docProp(
      "onIndexChange",
      "(index: number) => void",
      "—",
      "Yeni bir slayt öne gelirken çağrılır.",
    ),
    boolProp(
      "autoPlay",
      true,
      "Kullanıcı dokunana kadar kendi kendine ilerler; imleç üstündeyken bekler.",
    ),
    numberProp(
      "interval",
      4,
      [1.5, 15, 0.5],
      "Otomatik geçişte her slaytın önde kaldığı süre (saniye).",
    ),
    numberProp("stack", 3, [0, 3, 1], "Öndeki slaytın arkasından görünen önceki slayt sayısı."),
  ],
  shared: ["paused"],
};

export default item;

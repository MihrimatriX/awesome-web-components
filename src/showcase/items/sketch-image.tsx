import { lazy } from "react";
import {
  colorProp,
  docProp,
  interactiveDoc,
  numberProp,
  type ShowcaseItem,
  selectProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "sketch-image",
  title: "Sketch Image",
  original: "İplikle Çizilen Görsel",
  exportName: "SketchImage",
  type: "Canvas",
  category: "Görsel",
  description:
    "Binlerce ince, kıvrımlı renkli iplik resmin hatlarını izleyerek kendini çizer ve sonunda iplikten işlenmiş bir tabloya dönüşür. Yeni resim, tıkladığın noktadan yayılarak eskisinin yerini alır.",
  hint: "Sonraki resmi çizdirmek için tıkla, dokun veya Enter'a bas. Resim bitince üzerinde gezinirsen yeni iplikler eklenir.",
  Component: lazy(() =>
    import("../../components/images/SketchImage").then((m) => ({ default: m.SketchImage })),
  ),
  props: [
    docProp(
      "images",
      "readonly ImageItem[]",
      "6 hazır manzara",
      "Sırayla çizilecek resimler. Başka siteden gelip CORS izni olmayanlar da çizilir, ama iplikler resmin hatlarını izleyemez; yüklenemeyenin yerine hazır bir manzara gelir.",
    ),
    numberProp(
      "strokes",
      20000,
      [2000, 40000, 1000],
      "Orta boy bir kutudaki iplik sayısı; kalite ayarına göre azalır.",
    ),
    numberProp("strokeWidth", 1, [0.5, 3, 0.1], "İplik kalınlığı çarpanı."),
    numberProp(
      "curl",
      0.35,
      [0, 1, 0.05],
      "İpliklerin kıvrımı: 0 resmin hatlarını izler, 1 iyice kıvırcıktır.",
    ),
    numberProp(
      "interval",
      5,
      [0, 20, 1],
      "Tamamlanan resmin, sonraki çizilmeye başlamadan önce bekleyeceği saniye. 0 otomatik geçişi kapatır.",
    ),
    selectProp(
      "fit",
      "cover",
      ["cover", "contain"],
      "Resim kutuyu kırpılarak doldurur ya da tamamı görünür.",
    ),
    colorProp("background", "#101116", "Resmin arkasındaki renk."),
    interactiveDoc("Tıklayarak resim değiştirmeyi ve imleçle iplik eklemeyi açar."),
    docProp("index", "number", "—", "Gösterilen resmi dışarıdan yönetmek için sıra numarası."),
    docProp("defaultIndex", "number", "0", "Başlangıçta gösterilecek resim."),
    docProp("onIndexChange", "(index: number) => void", "—", "Resim değişince çağrılır."),
  ],
};

export default item;

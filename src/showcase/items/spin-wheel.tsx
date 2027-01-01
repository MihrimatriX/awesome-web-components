import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "spin-wheel",
  title: "Spin Wheel",
  original: "Çarkıfelek",
  exportName: "SpinWheel",
  type: "DOM",
  category: "Oyun",
  description:
    "Panayır çarkı: düğmeye bas ya da çarkı savur, ibre her çivide bükülüp geri fırlar, çark doğal biçimde yavaşlar ve kazanan dilim parlar. Sonuç, çark dönmeden önce ağırlıklara göre seçilir. Eğlence içindir; kumar ya da gerçek ödül çekilişi için değildir.",
  hint: "Ortadaki düğmeye bas ya da çarkı parmağınla savur.",
  Component: lazy(() =>
    import("../../components/games/SpinWheel").then((m) => ({ default: m.SpinWheel })),
  ),
  props: [
    docProp(
      "items",
      "(string | SpinWheelItem)[]",
      "8 örnek dilim",
      "Dilimler: düz metin ya da label ile isteğe bağlı weight, color ve icon. 2 ile 24 arası dilim olur.",
    ),
    numberProp(
      "duration",
      6,
      [2, 12, 0.5],
      "Düğmeyle başlayan dönüşün süresi (saniye). Savurmada süreyi hız belirler.",
    ),
    colorProp("rimColor", "#b3203f", "Çemberin ve ortadaki düğmenin rengi."),
    colorProp("background", "#2cc4b3", "Çarkın arkasındaki renk."),
    boolProp("autoPlay", true, "Biri dokunana kadar ara sıra kendi kendine döner."),
    docProp(
      "labels",
      "Partial<SpinWheelLabels>",
      "İngilizce metinler",
      "Başlık, ipucu, düğme ve sonuç metinleri. Başka bir dil için değiştir.",
    ),
    docProp("onSpin", "() => void", "—", "Dönüş başlayınca çağrılır."),
    docProp(
      "onResult",
      "(item: string | SpinWheelItem, index: number) => void",
      "—",
      "Çark durunca kazanan dilim ve sırasıyla çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

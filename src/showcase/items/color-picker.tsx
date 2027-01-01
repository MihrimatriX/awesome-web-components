import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "color-picker",
  title: "Color Picker",
  original: "Renk Seçici",
  exportName: "ColorPicker",
  type: "DOM",
  category: "Form",
  description:
    "Bütün kutuyu seçtiğin renge boyayan bir renk seçici: renk tonu halkada, doygunluk ve parlaklık ortadaki karede. Yazının okunurluğunu ölçer, açık ve koyu tonları gösterir, kodu tek tıkla kopyalar.",
  hint: "Halkayı ve kareyi sürükle ya da alana bir HEX kodu yapıştır. Klavyede ok tuşları küçük, Shift ile ok tuşları büyük adım atar.",
  Component: lazy(() =>
    import("../../components/forms/ColorPicker").then((m) => ({ default: m.ColorPicker })),
  ),
  props: [
    docProp("value", "string", "—", "Rengi kendin tutuyorsan seçili renk, #rrggbb olarak."),
    colorProp("defaultValue", "#2f6bff", "Rengi bileşen tutarken başlangıç rengi."),
    docProp(
      "onValueChange",
      "(value: string) => void",
      "—",
      "Renk değişince yeni renkle çağrılır; değer her zaman küçük harfli #rrggbb biçimindedir.",
    ),
    selectProp(
      "hue",
      "ring",
      ["ring", "rail"],
      "Renk tonu karenin çevresindeki halkada mı, yanındaki çubukta mı seçilsin. Alçak kutularda hep çubuk kullanılır.",
    ),
    docProp(
      "swatches",
      "string[]",
      "8 renk",
      "Alanın altındaki hazır renkler, #rrggbb olarak. Boş liste satırı gizler.",
    ),
    selectProp("theme", "light", ["light", "dark"], "Panelin görünümü: açık ya da koyu."),
    boolProp("autoPlay", false, "Biri seçiciyi kullanana kadar birkaç renk arasında dolaşır."),
    docProp(
      "labels",
      "Partial<ColorPickerLabels>",
      "İngilizce metinler",
      "Düğme yazıları ve ekran okuyucu metinleri; yalnızca değiştirmek istediklerini ver.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

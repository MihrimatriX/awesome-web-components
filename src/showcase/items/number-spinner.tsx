import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "number-spinner",
  title: "Number Spinner",
  original: "Animasyonlu Sayı Ayarlayıcı",
  exportName: "NumberSpinner",
  type: "DOM",
  category: "Form",
  description:
    "Uçlarında + ve − olan, değer arttıkça renkle dolan koyu, hap biçimli kaydırıcılar. Sayı, kilometre sayacı gibi hane hane döner; fare, dokunma ve klavyeyle çalışır.",
  hint: "Topuzu sürükle, + düğmesini basılı tut ya da ok tuşlarını kullan (Page Up/Down, Home, End de olur).",
  Component: lazy(() =>
    import("../../components/numbers/NumberSpinner").then((m) => ({ default: m.NumberSpinner })),
  ),
  props: [
    docProp(
      "items",
      "{ label: string; color?: string; min?: number; max?: number; step?: number }[]",
      "Bass, Mid, Treble",
      "Her kayıt bir kaydırıcı çizer. Kendi min, max ve step değerini alabilir.",
    ),
    docProp(
      "value",
      "number[]",
      "—",
      "Kontrollü kullanımda değerler; her kaydırıcı için bir tane.",
    ),
    docProp(
      "defaultValue",
      "number[]",
      "[36, 58, 82]",
      "Kontrolsüz kullanımda başlangıç değerleri.",
    ),
    docProp(
      "onValueChange",
      "(value: number[], index: number) => void",
      "—",
      "Bir değer değişince çağrılır; bütün değerleri ve değişenin sırasını alır.",
    ),
    numberProp("min", 0, [-100, 50, 5], "En küçük değer."),
    numberProp("max", 100, [60, 1000, 10], "En büyük değer."),
    numberProp("step", 1, [0.5, 20, 0.5], "İki değer arasındaki adım; ondalık olabilir."),
    boolProp("disabled", false, "Kaydırıcıları etkileşime kapatır."),
  ],
  shared: ["paused"],
};

export default item;

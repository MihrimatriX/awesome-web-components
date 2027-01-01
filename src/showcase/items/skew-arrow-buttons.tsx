import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "skew-arrow-buttons",
  title: "Skew Arrow Buttons",
  original: "Eğik Ok Düğmeleri",
  exportName: "SkewArrowButtons",
  type: "CSS",
  category: "Buton",
  description:
    "Yeşil yukarı ve kırmızı aşağı oku ışıldayan, pahlı ve eğik iki düğme aradaki sayıyı değiştirir. Basınca düğme yuvasına gömülür, rakamlar sayaç gibi döner.",
  hint: "Düğmelere tıkla ya da basılı tut; sayıya odaklanıp ok tuşlarını da kullanabilirsin.",
  Component: lazy(() =>
    import("../../components/buttons/SkewArrowButtons").then((m) => ({
      default: m.SkewArrowButtons,
    })),
  ),
  props: [
    docProp(
      "value",
      "number",
      "—",
      "Değeri dışarıdan yönetmek için; onValueChange ile kullanılır.",
    ),
    docProp("defaultValue", "number", "60", "Bileşen kendi değerini tutarken başlangıç değeri."),
    docProp("onValueChange", "(value: number) => void", "—", "Değer her değiştiğinde çağrılır."),
    docProp("onIncrement", "(value: number) => void", "—", "Değer arttığında çağrılır."),
    docProp("onDecrement", "(value: number) => void", "—", "Değer azaldığında çağrılır."),
    numberProp("min", 0, [-100, 50, 1], "En küçük değer. Sınır istemiyorsan -Infinity ver."),
    numberProp("max", 100, [51, 1000, 1], "En büyük değer. Sınır istemiyorsan Infinity ver."),
    numberProp("step", 1, [0.1, 10, 0.1], "Bir basışta değişen miktar."),
    textProp("label", "Level", "Sayının üstündeki küçük başlık; ekran okuyucu da bunu söyler."),
    colorProp("upColor", "#1dff5a", "Yukarı düğmesinin ışığı."),
    colorProp("downColor", "#ff2b3d", "Aşağı düğmesinin ışığı."),
  ],
  shared: ["paused"],
};

export default item;

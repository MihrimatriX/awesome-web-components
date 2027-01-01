import { lazy } from "react";
import { boolProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "day-night-city",
  title: "Day Night City",
  original: "Gece ve Gündüz Şehri",
  exportName: "DayNightCity",
  type: "Canvas",
  category: "Çizim",
  description:
    "Renkli evlerden bir sokak, bütün bir günü yaşar. Güneş batarken pencereler birer birer yanar, sokak lambaları ve yıldızlar çıkar, arabalar farlarını açıp geçer.",
  hint: "Gökyüzünü sağa sola sürükle: güneş ve ay parmağını izler. Klavyede ok tuşları saati yarım saat ilerletir.",
  Component: lazy(() =>
    import("../../components/illustrations/DayNightCity").then((m) => ({
      default: m.DayNightCity,
    })),
  ),
  props: [
    docProp(
      "time",
      "number",
      "—",
      "Saati dışarıdan yönetmek için 0–1 arası değer: 0 gece yarısı, 0.25 gün doğumu, 0.5 öğle, 0.75 gün batımı.",
    ),
    docProp("defaultTime", "number", "0.73", "Başlangıç saati, 0–1 arası."),
    docProp(
      "onTimeChange",
      "(time: number) => void",
      "—",
      "Gökyüzü sürüklenirken ya da ok tuşlarına basılınca yeni saatle çağrılır.",
    ),
    numberProp(
      "dayLength",
      26,
      [0, 120, 1],
      "Bir günün kaç saniye sürdüğü. 0 iken saat olduğu yerde durur.",
    ),
    docProp("colors", "string[]", "9 renk", "Evlerin duvar renkleri, soldan sağa dağıtılır."),
    boolProp("traffic", true, "Sokaktan araba geçirir."),
    interactiveDoc("Saat sürükleyerek ve klavyeyle değiştirilebilir."),
  ],
};

export default item;

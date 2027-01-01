import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem, selectProp, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "countdown-timer",
  title: "Countdown Timer",
  original: "Halkalı Geri Sayım",
  exportName: "CountdownTimer",
  type: "DOM",
  category: "Saat ve sayaç",
  description:
    "Gün, saat, dakika ve saniye için dört renkli halka: süre azaldıkça halkalar boşalır, uçlarındaki boncuk ilerler, rakamlar yuvarlanarak değişir. Sıfırda halkalar baştan sona dolar ve konfeti patlar.",
  hint: "duration değerini 5 yapıp sondaki kutlamayı izle. Duraklat ve yeniden başlat düğmeleri de çalışır.",
  Component: lazy(() =>
    import("../../components/numbers/CountdownTimer").then((m) => ({ default: m.CountdownTimer })),
  ),
  props: [
    docProp(
      "target",
      "Date | string | number",
      "—",
      "Bu ana kadar sayar ve duration'ın yerini alır. Sabit bir tarihe saydığı için düğmeler gizlenir.",
    ),
    numberProp(
      "duration",
      1068330,
      [5, 1209600, 5],
      "Kaç saniyeden geri sayılacağı. Değişince baştan başlar.",
    ),
    docProp(
      "units",
      '("days" | "hours" | "minutes" | "seconds")[]',
      "dördü birden",
      'Gösterilecek halkalar. En büyük birim kalanı üstlenir: ["minutes", "seconds"] ile 90:00 yazabilir.',
    ),
    selectProp("theme", "light", ["light", "dark"], "Krem rengi ya da koyu mor görünüm."),
    textProp("heading", "Doors open in", "Halkaların üstündeki başlık. Boş bırakılırsa kalkar."),
    textProp("doneText", "Doors are open!", "Süre bitince başlığın yerine geçen yazı."),
    boolProp("controls", true, "Duraklat ve yeniden başlat düğmelerini gösterir."),
    docProp(
      "colors",
      "string[]",
      '["#3d7bff", "#ff4d79", "#ffa51f", "#12b886"]',
      "Halkaların renkleri, soldan sağa.",
    ),
    docProp(
      "labels",
      "{ days?, hours?, minutes?, seconds?, pause?, resume?, restart?: string }",
      "İngilizce",
      "Birimlerin ve düğmelerin yazıları.",
    ),
    docProp("onComplete", "() => void", "—", "Süre bitince bir kez çağrılır."),
  ],
  shared: ["paused"],
};

export default item;

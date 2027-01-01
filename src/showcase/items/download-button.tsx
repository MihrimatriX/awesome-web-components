import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "download-button",
  title: "Download Button",
  original: "İndirme Düğmesi",
  exportName: "DownloadButton",
  type: "SVG",
  category: "Buton",
  description:
    "Basınca oku aşağı düşen, yüzdesi artan bir ilerleme halkasına, ardından çizilen bir onay işaretine dönüşen yuvarlak düğme. Gerçek ilerlemeyi ya da bir Promise'i izleyebilir; hata, tekrar deneme ve başa dönme durumları hazırdır.",
  hint: "Düğmeye bas, dolmasını bekle; bitince bir kez daha basarsan başa döner.",
  Component: lazy(() =>
    import("../../components/buttons/DownloadButton").then((m) => ({ default: m.DownloadButton })),
  ),
  props: [
    docProp(
      "onDownload",
      "() => unknown",
      "—",
      "İndirmeyi başlatan basışta çağrılır. Promise döndürürse düğme onun sonucunu bekler, reddedilirse hatayı gösterir.",
    ),
    docProp(
      "progress",
      "number",
      "—",
      "0–100 arası gerçek ilerleme. Verilmezse düğme kendi kendine sayar.",
    ),
    docProp(
      "status",
      '"idle" | "busy" | "done" | "error"',
      "—",
      "Durumu dışarıdan yönetmek için; onStatusChange ile birlikte kullanılır. progress olmadan verilen busy, sona yaklaşıp orada bekler.",
    ),
    docProp("onStatusChange", "(status) => void", "—", "Düğme başka bir duruma geçince çağrılır."),
    docProp(
      "labels",
      "{ idle, busy, done, error }",
      "İngilizce metinler",
      "Her durumda düğmenin yanında yazan söz. idle boş bırakılırsa yazılar gizlenir.",
    ),
    textProp("detail", "field-notes.zip, 24 MB", "Alttaki küçük satır; dosya adı ve boyutu gibi."),
    numberProp("duration", 3.2, [0.5, 20, 0.1], "progress verilmediğinde sayımın süresi (saniye)."),
    numberProp(
      "resetAfter",
      0,
      [0, 10, 0.5],
      "Bittikten kaç saniye sonra başa döneceği; 0 ise basılmasını bekler.",
    ),
    colorProp("color", "#1b1826", "Dairenin ve yazıların rengi."),
    colorProp("accentColor", "#ffd034", "İlerleme halkasının ve okun altındaki çizginin rengi."),
    textProp(
      "background",
      "radial-gradient(90% 120% at 30% 15%, #ffdf6b 0%, #ffcb2e 60%, #ffbe1a 100%)",
      "Arka plan; herhangi bir CSS background değeri, transparent da olur.",
    ),
    boolProp("autoPlay", true, "Kimse kullanmazken tüm akışı döngüde oynatır."),
  ],
  shared: ["paused"],
};

export default item;

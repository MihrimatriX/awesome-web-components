import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "counter-preloader",
  title: "Counter Preloader",
  original: "Sayaçlı Ön Yükleyici",
  exportName: "CounterPreloader",
  type: "DOM",
  category: "Yükleyici",
  description:
    "Kutuyu kaplayan bir açılış ekranı: dev, ince rakamlar dönerek 100'e kadar sayar. Sonra alttaki çizgi yükselip sayıyı ortadan keser, perde ikiye ayrılır ve içerik görünür.",
  hint: "Sayacın 100'e varmasını bekle; perde açıldıktan sonra gösterim baştan başlar.",
  Component: lazy(() =>
    import("../../components/loaders/CounterPreloader").then((m) => ({
      default: m.CounterPreloader,
    })),
  ),
  props: [
    docProp(
      "progress",
      "number",
      "—",
      "Gerçek ilerleme (0–100). Verilmezse sayaç kendi kendine ilerler; 100 olunca perde açılır.",
    ),
    numberProp("duration", 3.2, [1, 20, 0.2], "Otomatik sayımın süresi (saniye)."),
    boolProp(
      "loop",
      false,
      "Perdeyi yeniden kapatıp baştan sayar; tanıtım için. progress verilince kullanılmaz.",
    ),
    textProp("label", "Loading", "Çizginin altındaki küçük yazı."),
    colorProp("color", "#ffffff", "Sayının ve çizginin rengi."),
    colorProp("curtain", "#1d33e0", "Perdenin rengi."),
    docProp("onComplete", "() => void", "—", "Perde tamamen açılınca çağrılır."),
    docProp("children", "ReactNode", "karşılama görseli", "Perdenin arkasındaki içerik."),
  ],
  shared: ["paused"],
  preview: { loop: true },
};

export default item;

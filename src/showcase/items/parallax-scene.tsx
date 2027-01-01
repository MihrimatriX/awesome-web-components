import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "parallax-scene",
  title: "Parallax Scene",
  original: "Katmanlı Vadi",
  exportName: "ParallaxScene",
  type: "DOM",
  category: "Kaydırma",
  description:
    "Çizilmiş bir vadinin katmanları kaydırdıkça farklı hızlarda ayrılır: başlık dağların arkasına batar, gündüz gün batımına döner, kulübenin ışığı yanar ve ön plan yükselip metni getirir.",
  hint: "Kutunun içinde yavaşça aşağı kaydır; geri çıkınca gün yeniden doğar.",
  Component: lazy(() =>
    import("../../components/scroll/ParallaxScene").then((m) => ({ default: m.ParallaxScene })),
  ),
  props: [
    textProp(
      "title",
      "Evergreen",
      "Gökyüzündeki büyük başlık; kaydırdıkça dağların arkasına iner.",
    ),
    textProp(
      "tagline",
      "A valley between two lights",
      "Başlığın altındaki satır; boş bırakılırsa gizlenir.",
    ),
    textProp("heading", "The day folds itself away", "Kaydırmanın sonunda görünen ikinci başlık."),
    textProp(
      "text",
      "Peaks turn to embers, the forest goes quiet, and one window is still lit.",
      "İkinci başlığın altındaki metin.",
    ),
    numberProp(
      "depth",
      1,
      [0, 1, 0.05],
      "Katmanların birbirinden ne kadar ayrıldığı; 0 olunca hepsi tek bir resim gibi birlikte kayar.",
    ),
    numberProp(
      "dusk",
      1,
      [0, 1, 0.05],
      "Yolun sonunda akşamın ne kadar çöktüğü; 0 hep gündüz kalır.",
    ),
    docProp(
      "progress",
      "number",
      "—",
      "Konumu (0-1) dışarıdan, örneğin sayfanın kaydırmasından vermek için. Kutu artık kendi içinde kaymaz.",
    ),
    docProp(
      "onProgressChange",
      "(progress: number) => void",
      "—",
      "Kutu kaydıkça konumla (0-1) çağrılır.",
    ),
    boolProp("autoPlay", true, "Kullanıcı dokunana kadar kendi kendine gidip gelir."),
  ],
  shared: ["paused"],
};

export default item;

import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "scroll-mask-text",
  title: "Scroll Mask Text",
  original: "Kaydırınca Açılan Yazı",
  exportName: "ScrollMaskText",
  type: "SVG",
  category: "Kaydırma",
  description:
    "Dev bir kelimenin harfleri arkadaki manzaraya açılan pencerelerdir. Kaydırdıkça kelime büyür, bir daire sayfayı silip manzarayı ortaya çıkarır ve yazı tam dairenin kenarında renk değiştirir.",
  hint: "Kutunun içinde kaydır; geri kaydırınca sayfa yeniden kapanır.",
  Component: lazy(() =>
    import("../../components/scroll/ScrollMaskText").then((m) => ({ default: m.ScrollMaskText })),
  ),
  props: [
    textProp("text", "Forest", "Pencere gibi kullanılan kelime. Kısa ve tek kelime en iyisidir."),
    docProp("image", "string", "çizim çam ormanı", "Arkadaki resmin adresi."),
    textProp(
      "caption",
      "Pine, mist and the first light of the day.",
      "Manzara açılınca kelimenin altında beliren satır. Boş bırakılırsa görünmez.",
    ),
    colorProp("pageColor", "#f7f6f1", "Manzarayı örten sayfanın rengi."),
    colorProp("textColor", "#ffffff", "Manzara açıldığında kelimenin aldığı renk."),
    numberProp("growth", 0.5, [0, 1, 0.05], "Kelimenin yol boyunca ne kadar büyüdüğü."),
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

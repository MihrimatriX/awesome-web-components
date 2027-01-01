import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "scratch-reveal",
  title: "Scratch Reveal",
  original: "Kazı Kazan Kartı",
  exportName: "ScratchReveal",
  type: "Canvas",
  category: "Görsel",
  description:
    "Metal folyoyu madeni parayla kazı, altından resim çıksın. Kazınan yerlerin kenarı tırtıklıdır, kırıntılar aşağı dökülür; folyonun yarısından biraz fazlası gidince kalanı kendiliğinden dökülür.",
  hint: "Folyoya basılı tutup imleci ya da parmağını gezdir. Klavyeyle açmak için düğmeyi kullan.",
  Component: lazy(() =>
    import("../../components/images/ScratchReveal").then((m) => ({ default: m.ScratchReveal })),
  ),
  props: [
    docProp(
      "image",
      "ImageItem",
      "hazır manzara",
      "Folyonun altındaki resim; title ve text resmin üzerine yazılır.",
    ),
    docProp(
      "children",
      "ReactNode",
      "—",
      "Resim yerine folyonun altına, ortaya konacak kendi içeriğin.",
    ),
    colorProp("foilColor", "#d6a548", "Folyonun rengi."),
    textProp(
      "foilText",
      "Scratch here",
      "Folyonun üzerindeki yazı; boş bırakılırsa folyo düz olur.",
    ),
    numberProp("brush", 1, [0.5, 2, 0.1], "Kazıma izinin kalınlık çarpanı."),
    numberProp(
      "threshold",
      0.55,
      [0.1, 1, 0.05],
      "Kalan folyonun kendiliğinden dökülmesi için kazınması gereken oran.",
    ),
    colorProp("backdrop", "#0e5a47", "Kartın arkasındaki renk."),
    boolProp("autoPlay", true, "Ziyaretçi dokunana kadar para kendi kendine kazır."),
    textProp("revealLabel", "Reveal", "Folyoyu kaldıran düğmenin yazısı."),
    textProp("resetLabel", "Scratch again", "Resim açıldıktan sonra aynı düğmenin yazısı."),
    docProp("onReveal", "() => void", "—", "Resim kazınarak ya da düğmeyle açılınca çağrılır."),
    docProp(
      "onProgress",
      "(share: number) => void",
      "—",
      "Kazırken açılan oranı 0 ile 1 arasında verir.",
    ),
  ],
  shared: ["paused"],
};

export default item;

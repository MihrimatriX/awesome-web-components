import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "pixel-button",
  title: "Pixel Button",
  original: "Piksel Düğme",
  exportName: "PixelButton",
  type: "DOM + Canvas",
  category: "Buton",
  description:
    "Yüzeyi küçük kare piksellerle kaplı düğmeler. İmlecin çevresindeki pikseller titreşerek yanar ve arkasından söner; yazı, yanan piksellerin üzerinde koyu renge döner.",
  hint: "İmleci düğmelerin üzerinde gezdir, tıkla ya da Tab ile odaklan; klavyede pikseller ortadan yayılır.",
  Component: lazy(() =>
    import("../../components/buttons/PixelButton").then((m) => ({ default: m.PixelButton })),
  ),
  props: [
    docProp(
      "items",
      "PixelButtonItem[]",
      "3 örnek düğme",
      'Düğmeler: label, color, variant ("trail" | "flood" | "sparkle") ve href.',
    ),
    numberProp("rows", 8, [4, 16, 1], "Düğmenin yüksekliğine sığan piksel sayısı."),
    colorProp("buttonColor", "#1b1a22", "Sönük düğmenin rengi."),
    colorProp("textColor", "#f4f3f8", "Sönük düğmedeki yazının rengi."),
    textProp(
      "background",
      "#0c0b10",
      "Arka plan; herhangi bir CSS background değeri, transparent da olur.",
    ),
    boolProp("autoPlay", true, "Kimse kullanmazken pikselleri düğmelerin üzerinde gezdirir."),
    docProp("onSelect", "(item, index) => void", "—", "Bir düğmeye basılınca çağrılır."),
  ],
  shared: ["speed", "paused"],
};

export default item;

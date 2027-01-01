import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "flashlight-grid",
  title: "Flashlight Grid",
  original: "El Feneri Duvarı",
  exportName: "FlashlightGrid",
  type: "Canvas",
  category: "İmleç",
  description:
    "Pahlı karolardan örülü karanlık bir duvar. Kenarlar yalnızca imlecin tuttuğu renkli ışığa yakınken ve ona dönükken parlar; fener yol aldıkça renk de döner.",
  hint: "İmleci duvarda gezdir, tıklayıp geride bir süre yanan lambalar bırak.",
  Component: lazy(() =>
    import("../../components/cursor/FlashlightGrid").then((m) => ({ default: m.FlashlightGrid })),
  ),
  props: [
    colorProp(
      "color",
      "#35f2a0",
      "Fenerin başlangıç rengi. Beyaz ya da gri, düz beyaz ışık verir.",
    ),
    numberProp(
      "hueShift",
      24,
      [0, 120, 2],
      "Işık 100 piksel yol alınca rengin kaç derece döndüğü. 0 tek renk bırakır.",
    ),
    numberProp(
      "tileSize",
      92,
      [40, 200, 4],
      "Karo genişliği (piksel). Küçük kutularda karolar da küçülür.",
    ),
    numberProp("reach", 2.9, [1, 6, 0.1], "Işığın kaç karo öteye ulaştığı."),
    numberProp(
      "lampLife",
      7,
      [0, 30, 1],
      "Tıklayınca bırakılan lambanın kaç saniye yandığı. 0 lambaları kapatır.",
    ),
    colorProp("background", "#1b1c21", "Duvarın rengi."),
    interactiveDoc("Fener imleci izler, tıklama lamba bırakır."),
  ],
};

export default item;

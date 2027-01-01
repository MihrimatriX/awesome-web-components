import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "lightning-storm",
  title: "Lightning Storm",
  original: "Yıldırım Fırtınası",
  exportName: "LightningStorm",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Gece denizinde fırtına: rüzgârla eğilen yağmur, dalgalar ve bir deniz feneri. Dallanan yıldırım bulutları, denizi ve kayalıkları aydınlatır. Işık yumuşakça yükselip söner; parlamalar arasında en az üç saniye geçer.",
  hint: "Yıldırımın düşeceği yere tıkla. Az önce bir tane düştüyse orada yük birikir, yenisi sırası gelince düşer.",
  Component: lazy(() =>
    import("../../components/canvas/LightningStorm").then((m) => ({ default: m.LightningStorm })),
  ),
  props: [
    numberProp("rain", 1, [0, 2, 0.1], "Yağmurun şiddeti: 0 yağmursuz, 2 sağanak."),
    numberProp(
      "wind",
      -0.45,
      [-1, 1, 0.05],
      "Rüzgârın yönü ve gücü; yağmuru eğer, bulutları sürükler.",
    ),
    numberProp(
      "interval",
      7,
      [0, 30, 1],
      "Yıldırımlar arasındaki ortalama saniye (en az 4). 0 olursa yalnızca tıklayınca düşer.",
    ),
    colorProp("color", "#b9c8ff", "Yıldırımın ve yaydığı ışığın rengi."),
    interactiveDoc("Tıklanan yere yıldırım düşsün."),
    docProp(
      "onStrike",
      "(strike: { x: number; y: number }) => void",
      "—",
      "Her yıldırımda, düştüğü yerin kutu içindeki konumuyla (0–1) çağrılır; gök gürültüsü sesi için uygundur.",
    ),
  ],
};

export default item;

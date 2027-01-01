import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "isometric-layers",
  title: "Isometric Layers",
  original: "İzometrik Katmanlar",
  exportName: "IsometricLayers",
  type: "CSS",
  category: "Menü",
  description:
    "Yan yüzleri gerçekten çizilen izometrik levhalar: seçilen levha yığından kayarak çıkar, renkli ışığını altındakilere düşürür. Katman yığını ya da menü olarak kullanılabilir.",
  hint: "Bir levhanın üzerine gel; tıklayınca seçili kalır. variant ile menü görünümüne geç.",
  Component: lazy(() =>
    import("../../components/effects/IsometricLayers").then((m) => ({
      default: m.IsometricLayers,
    })),
  ),
  props: [
    selectProp(
      "variant",
      "stack",
      ["stack", "menu"],
      "stack: birbirinden ayrılan kare katmanlar. menu: yazısı ön yüzünde duran uzun levhalar.",
    ),
    colorProp("color", "#ff3b58", "En üstteki levhanın ışığı."),
    colorProp(
      "colorAlt",
      "#2684ff",
      "En alttaki levhanın ışığı; aradakiler bu iki rengin karışımıdır.",
    ),
    boolProp("autoPlay", true, "Bir levha seçilene kadar levhaları sırayla dışarı kaydırır."),
    docProp(
      "items",
      "IsometricLayerItem[]",
      "variant'a göre hazır liste",
      "Yukarıdan aşağıya levhalar: label, icon, color ve href.",
    ),
    docProp("value", "number | null", "—", "Seçili levhanın sırası (kontrollü kullanım)."),
    docProp("defaultValue", "number | null", "null", "Başlangıçta seçili olan levha."),
    docProp(
      "onValueChange",
      "(value: number | null, item: IsometricLayerItem) => void",
      "—",
      "Bir levhaya basılınca çalışır. Seçili levhaya tekrar basılırsa null gelir.",
    ),
  ],
  shared: ["paused"],
};

export default item;

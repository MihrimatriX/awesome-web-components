import { lazy } from "react";
import {
  colorProp,
  docProp,
  interactiveDoc,
  numberProp,
  type ShowcaseItem,
  selectProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "liquid-bowl",
  title: "Liquid Bowl",
  original: "Parlayan Sıvı Kaseleri",
  exportName: "LiquidBowl",
  type: "Canvas",
  category: "Çizim",
  description:
    "Cam kaselerin içinde parlayan renkli sıvılar. Kase sallanınca sıvı gerçek bir dalga gibi camdan cama çarpar, kabarcıklar yükselir ve renkli ışık masaya vurur.",
  hint: "İmleci kaselerin üzerinden hızlıca geçir ya da sıvıya tıkla; tubes seçeneği uzun cam tüpler gösterir.",
  Component: lazy(() =>
    import("../../components/illustrations/LiquidBowl").then((m) => ({ default: m.LiquidBowl })),
  ),
  props: [
    selectProp("variant", "bowls", ["bowls", "tubes"], "Yuvarlak kaseler ya da uzun tüpler."),
    docProp(
      "vessels",
      "LiquidBowlVessel[]",
      "3 kase / 4 tüp",
      "Kaplar: color ve isteğe bağlı level (0-1). En fazla 8 kap; dar kutularda raflara dizilir.",
    ),
    numberProp(
      "level",
      0.55,
      [0, 1, 0.01],
      "Kendi level değeri olmayan kapların doluluğu. Değişince sıvı yumuşakça yükselir veya alçalır.",
    ),
    numberProp("bubbles", 1, [0, 2, 0.1], "Kabarcık miktarı."),
    numberProp("glow", 1, [0, 1.5, 0.05], "Kapların çevresine ve masaya yayılan ışığın gücü."),
    colorProp("background", "#12132b", "Odanın rengi."),
    interactiveDoc("İmleç hareketi sıvıyı çalkalasın, tıklama yüzeye damla düşürsün."),
  ],
};

export default item;

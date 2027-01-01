import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "aqua-button",
  title: "Aqua Button",
  original: "Su Damlası Buton",
  exportName: "AquaButton",
  type: "CSS",
  category: "Buton",
  description:
    "Islak ve saydam jelden yapılmış gibi duran parlak butonlar. İçlerinde su ışıkları oynaşır, yüzeydeki parıltı imlece doğru kayar; basınca damla gibi ezilip yaylanarak toparlanırlar.",
  hint: "İmleci butonların çevresinde gezdir, sonra birine bas ve bırak.",
  Component: lazy(() =>
    import("../../components/buttons/AquaButton").then((m) => ({ default: m.AquaButton })),
  ),
  props: [
    docProp(
      "buttons",
      "{ label: string; tint?: string; href?: string; onPress?: () => void }[]",
      "3 buton",
      "Butonlar; tek öğe verirsen tek buton çizilir.",
    ),
    docProp("tint", "string", "—", "Kendi rengi olmayan bütün butonların jel rengi."),
    numberProp("caustics", 0.8, [0, 1, 0.05], "Jelin içinde ve gölgede oynaşan ışığın gücü."),
    numberProp("squash", 0.6, [0, 1, 0.05], "Basınca damlanın ne kadar ezileceği."),
    colorProp("background", "#eef2f6", "Açık renkli zeminin rengi."),
    boolProp("autoPlay", true, "Kimse dokunmazken parıltıyı gezdirir ve butonlara sırayla basar."),
  ],
  shared: ["paused"],
};

export default item;

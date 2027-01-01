import { lazy } from "react";
import { boolProp, colorProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "neon-blade-text",
  title: "Neon Blade Text",
  original: "Işık Kılıcıyla Neon Yazı",
  exportName: "NeonBladeText",
  type: "SVG",
  category: "Metin",
  description:
    "Karanlık odada gezen dikey bir ışık çubuğu, arkasında cam tüpten neon harfler yakar ve dönerken hepsini söndürür. Yeni yanan harfler önce akkor beyazdır, sonra kendi rengine döner; hepsi ıslak zemine yansır.",
  hint: "İmleci sağa sola götür: ışık çubuğu seni izler, yazıyı sen yakıp söndürürsün.",
  Component: lazy(() =>
    import("../../components/text/NeonBladeText").then((m) => ({ default: m.NeonBladeText })),
  ),
  props: [
    textProp(
      "text",
      "AFTER DARK",
      "Neon tabela. Latin harfleri, rakamlar ve Türkçe harfler cam tüp olarak çizilir.",
    ),
    colorProp("color", "#ff3f8e", "Yanan harflerin rengi."),
    colorProp("bladeColor", "#4fdcff", "Işık çubuğunun rengi."),
    colorProp("background", "#10142a", "Karanlık odanın rengi."),
    numberProp("reflection", 0.75, [0, 1, 0.05], "Zeminin ıslaklığı: 0 yansıma yok, 1 ayna gibi."),
    boolProp("interactive", true, "Işık çubuğu imleci ve parmağı izler."),
  ],
  shared: ["speed", "paused"],
};

export default item;

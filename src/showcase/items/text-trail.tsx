import { lazy } from "react";
import {
  boolProp,
  colorProp,
  docProp,
  interactiveDoc,
  numberProp,
  type ShowcaseItem,
  textProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "text-trail",
  title: "Text Trail",
  original: "Yazı İzi",
  exportName: "TextTrail",
  type: "DOM",
  category: "İmleç",
  description:
    "Cümlenin harfleri imlecin peşinden yılan gibi, birbirine yaylarla bağlıymış gibi süzülür. Yön değişince harfler sırayla dönüp yer değiştirir, böylece yazı ters okunmaz.",
  hint: "İmleci kutunun içinde gezdir; bıraktığında yazı kendi kendine yüzmeye devam eder.",
  Component: lazy(() =>
    import("../../components/cursor/TextTrail").then((m) => ({ default: m.TextTrail })),
  ),
  props: [
    textProp("text", "WORDS THAT FOLLOW YOU", "İmleci izleyen cümle (en fazla 80 karakter)."),
    docProp(
      "colors",
      "string[]",
      '["#5eead4", "#38bdf8", "#a78bfa", "#f472b6", "#fb923c"]',
      "İmleçten son harfe doğru uzanan renk geçişi.",
    ),
    docProp("fontSize", "number | string", "kutuya göre", "Harf boyutu."),
    numberProp(
      "elasticity",
      0.45,
      [0, 1, 0.05],
      "Harflerin birbirine ne kadar gevşek bağlı olduğu: 0 sıkı zincir, 1 lastik gibi.",
    ),
    boolProp(
      "keepReadable",
      true,
      "İz ters yöne uzandığında harflerin sırasını değiştirir, yazı hep doğru okunur.",
    ),
    colorProp("background", "#0c0e14", "Noktalı ızgaranın arkasındaki renk."),
    interactiveDoc("İmleci ve dokunuşu izler. Kapalıyken yazı kendi başına yüzer."),
  ],
  shared: ["speed", "paused"],
};

export default item;

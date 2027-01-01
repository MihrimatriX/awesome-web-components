import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "scramble-text",
  title: "Scramble Text",
  original: "Şifre Çözen Yazı",
  exportName: "ScrambleText",
  type: "DOM",
  category: "Metin",
  description:
    "Harfler rastgele simgelerin arasından geçip soldan sağa yerine oturur, sonra yazı bir sonrakine dönüşür. Her harfin yeri sabittir, simgeler dönerken satır hiç titremez.",
  hint: "İmleci harflerin üzerinden geçir, yalnızca dokunduğun harfler karışsın. Tıklayınca bütün yazı yeniden çözülür.",
  Component: lazy(() =>
    import("../../components/text/ScrambleText").then((m) => ({ default: m.ScrambleText })),
  ),
  props: [
    textProp(
      "text",
      "",
      "Tek bir yazı. Verilirse texts kullanılmaz; değiştiğinde eskisi karışıp yenisine dönüşür.",
    ),
    docProp(
      "texts",
      "string[]",
      '["ACCESS GRANTED", "STAY CURIOUS", "HELLO WORLD"]',
      "Sırayla gösterilen yazılar.",
    ),
    colorProp("color", "#14160a", "Yerine oturmuş harflerin rengi."),
    colorProp("accent", "#5a2bff", "Oturmak üzere olan harfin arkasındaki karonun rengi."),
    colorProp("background", "#d6f74c", "Zemin rengi."),
    textProp("glyphs", "!<>-/[]{}=+*^?#$%0137", "Harflerin aralarından geçtiği simgeler."),
    numberProp(
      "hold",
      2400,
      [500, 8000, 100],
      "Tamamlanan yazının ekranda kalma süresi (milisaniye).",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

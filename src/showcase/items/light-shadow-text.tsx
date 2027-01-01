import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "light-shadow-text",
  title: "Light Shadow Text",
  original: "Işık ve Gölge Yazısı",
  exportName: "LightShadowText",
  type: "DOM + Canvas",
  category: "Metin",
  description:
    "Gri duvardaki ince yazı, sürüklenebilen küçük bir ampulle aydınlanır ve uzun, yumuşak bir gölge düşürür. Gölgenin yönü, boyu ve bulanıklığı ampulün uzaklığına göre gerçek zamanlı değişir.",
  hint: "Ampulü sürükle ya da duvarda bir yere bas. Klavyede ampulü seçip ok tuşlarını kullan; Shift ile daha ince adımlar atar.",
  Component: lazy(() =>
    import("../../components/text/LightShadowText").then((m) => ({ default: m.LightShadowText })),
  ),
  props: [
    textProp("text", "Shadow", "Duvardaki yazı."),
    colorProp("textColor", "#f7f4ee", "Harflerin rengi."),
    colorProp("wallColor", "#808085", "Duvarın rengi."),
    colorProp("lightColor", "#fff3dc", "Işığın rengi."),
    numberProp("depth", 1, [0, 2, 0.05], "Harflerin duvardan uzaklığı; gölgenin boyunu belirler."),
    numberProp("softness", 1, [0, 2, 0.05], "Gölge uzadıkça kenarlarının ne kadar yumuşadığı."),
    docProp(
      "defaultPosition",
      "{ x: number; y: number }",
      "{ x: 0.17, y: 0.24 }",
      "Ampulün ilk yeri; kutunun eni ve boyunun kesri olarak.",
    ),
    docProp(
      "position",
      "{ x: number; y: number }",
      "—",
      "Ampulün yerini dışarıdan yönetir. Verildiğinde ampul kendi kendine gezinmez.",
    ),
    docProp(
      "onPositionChange",
      "(position: { x: number; y: number }) => void",
      "—",
      "Kullanıcı ampulü oynattığında yeni konumla çağrılır.",
    ),
    textProp(
      "lampLabel",
      "Lamp. Use the arrow keys to move it.",
      "Ampulün ekran okuyuculara söylenen adı.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

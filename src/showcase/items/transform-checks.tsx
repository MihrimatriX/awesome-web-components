import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "transform-checks",
  title: "Transform Checks",
  original: "Katlanan Onay Kutuları",
  exportName: "TransformChecks",
  type: "SVG",
  category: "Form",
  description:
    "Kutuları dört ayrı kenardan oluşan bir soru. Bir yanıtı seçince kutusu katlanır ve aynı çizgilerden onay işareti, çarpı ya da kısa çizgi çıkar; seçim kalkınca yeniden kare olur.",
  hint: "Yanıtlara tıkla ya da odaklanıp ok tuşlarını kullan. multiple açıkken birden çok yanıt seçilir.",
  Component: lazy(() =>
    import("../../components/forms/TransformChecks").then((m) => ({ default: m.TransformChecks })),
  ),
  props: [
    textProp("question", "Coming to the rooftop dinner?", "Soru metni."),
    textProp(
      "note",
      "Friday at eight, rain or shine.",
      "Sorunun altındaki küçük yazı. Boş bırakılırsa görünmez.",
    ),
    docProp(
      "choices",
      "TransformChecksChoice[]",
      "4 örnek yanıt",
      "Yanıtlar: label ve isteğe bağlı value, mark (check, cross, dash), disabled.",
    ),
    boolProp("multiple", false, "Tek seçim yerine çoklu seçim: radyo düğmeleri onay kutusu olur."),
    docProp("value", "string[]", "—", "Seçili yanıtları dışarıdan yönetmek için."),
    docProp("defaultValue", "string[]", "[]", "Başlangıçta seçili olan yanıtlar."),
    docProp(
      "onValueChange",
      "(value: string[]) => void",
      "—",
      "Seçim değişince seçili yanıtların listesiyle çağrılır.",
    ),
    docProp("name", "string", "—", "Form gönderilirken kullanılan alan adı."),
    colorProp("background", "#2137d8", "Zemin rengi."),
    colorProp("color", "#ffffff", "Yazının ve boş kutuların rengi."),
    docProp(
      "markColors",
      "{ check?, cross?, dash? }",
      "yeşil, mercan, mavi",
      "Üç işaretin renkleri.",
    ),
    boolProp("autoPlay", false, "Kullanıcı gelene kadar yanıtları sırayla seçer."),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

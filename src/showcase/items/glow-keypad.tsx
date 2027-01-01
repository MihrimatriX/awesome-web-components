import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "glow-keypad",
  title: "Glow Keypad",
  original: "Işıklı Tuş Takımı",
  exportName: "GlowKeypad",
  type: "CSS",
  category: "Form",
  description:
    "Telefonların hızlı ayarları gibi bir tuş takımı. Kalın, koyu tuşlar basılınca yuvasına gömülür; simgeleri parlar ve kenarlarından ışık sızar. Aynı anda birden çok tuş açık kalabilir.",
  hint: "Tuşlara bas; tekrar basınca söner.",
  Component: lazy(() =>
    import("../../components/forms/GlowKeypad").then((m) => ({ default: m.GlowKeypad })),
  ),
  props: [
    docProp(
      "items",
      "GlowKeypadItem[]",
      "8 tuş",
      "Tuşlar: etiket, simge adı ya da kendi öğen, isteğe bağlı kimlik (id), ışık rengi ve devre dışı durumu.",
    ),
    docProp(
      "value",
      "string[]",
      "—",
      "Yanan tuşların kimlikleri; verilirse durumu sen yönetirsin.",
    ),
    docProp(
      "defaultValue",
      "string[]",
      '["wifi", "focus", "torch"]',
      "Başlangıçta yanan tuşlar. Kendi items listeni verirsen boş başlar.",
    ),
    docProp(
      "onChange",
      "(value: string[]) => void",
      "—",
      "Bir tuşa basılınca yanan tüm tuşların kimlikleriyle çağrılır.",
    ),
    colorProp("color", "#8ff0ff", "Tuşların ışığı."),
    boolProp(
      "labels",
      true,
      "Etiketleri tuşların üzerine yazar; ekran okuyucular her durumda duyurur.",
    ),
    docProp(
      "background",
      "string",
      "mor geçiş",
      "Tuş takımının arkasındaki zemin; her CSS arka planı olur.",
    ),
    boolProp(
      "autoPlay",
      false,
      "Biri kullanana kadar tuşlara kendiliğinden basar; bu sırada onChange çağrılmaz.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

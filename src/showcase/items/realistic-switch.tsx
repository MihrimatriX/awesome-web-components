import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "realistic-switch",
  title: "Realistic Switch",
  original: "Gerçekçi Anahtar",
  exportName: "RealisticSwitch",
  type: "CSS",
  category: "Form",
  description:
    "Siyah bir panele dizilmiş gerçek gibi duran anahtarlar. Basılan uç içeri gömülür, öbür uç kalkar; ışık, gölge ve lambalar da onunla birlikte yer değiştirir.",
  hint: "Anahtarlara tıkla ya da Tab ile üzerine gelip boşluk tuşuna bas.",
  Component: lazy(() =>
    import("../../components/forms/RealisticSwitch").then((m) => ({ default: m.RealisticSwitch })),
  ),
  props: [
    docProp(
      "items",
      "RealisticSwitchItem[]",
      "4 anahtar",
      "Anahtarlar: etiket, isteğe bağlı kimlik (id), lamba rengi ve devre dışı durumu.",
    ),
    docProp(
      "value",
      "string[]",
      "—",
      "Açık anahtarların kimlikleri; verilirse durumu sen yönetirsin.",
    ),
    docProp(
      "defaultValue",
      "string[]",
      '["power", "heater"]',
      "Başlangıçta açık olan anahtarlar. Kendi items listeni verirsen boş başlar.",
    ),
    docProp(
      "onValueChange",
      "(value: string[]) => void",
      "—",
      "Bir anahtar çevrilince açık olanların kimlikleriyle çağrılır.",
    ),
    colorProp("color", "#3dff74", "Açık anahtarın lamba rengi."),
    colorProp("offColor", "#ff3a2e", "Kapalı anahtarda yanan halkanın rengi."),
    docProp(
      "background",
      "string",
      "koyu gri geçiş",
      "Panelin arkasındaki zemin; her CSS arka planı olur.",
    ),
    boolProp(
      "autoPlay",
      false,
      "Biri kullanana kadar anahtarları kendiliğinden çevirir; bu sırada onValueChange çağrılmaz.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

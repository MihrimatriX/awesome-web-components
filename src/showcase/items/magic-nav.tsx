import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "magic-nav",
  title: "Magic Nav",
  original: "Sihirli Menü",
  exportName: "MagicNav",
  type: "SVG",
  category: "Menü",
  description:
    "Açık sekmenin ikonu renkli bir diskle çubuktan dışarı çıkar. Başka bir ikona basınca disk sıçrar, altındaki oyuk da sıvı gibi uzayarak onunla birlikte kayar; oyuk gerçek bir boşluk olduğu için her zeminde çalışır.",
  hint: "Bir ikona tıkla. Uzaktaki bir ikona geçince aradakiler de dalgalanır.",
  Component: lazy(() =>
    import("../../components/navigation/MagicNav").then((m) => ({ default: m.MagicNav })),
  ),
  props: [
    docProp(
      "items",
      "MagicNavItem[]",
      "5 örnek öğe",
      "Menü öğeleri: label, icon ve isteğe bağlı id, color, href. id yoksa label kullanılır; her öğede farklı olmalı.",
    ),
    docProp("value", "string", "—", "Açık öğeyi dışarıdan yönetirken onun kimliği."),
    docProp("defaultValue", "string", "ilk öğe", "Başlangıçta açık olan öğenin kimliği."),
    docProp(
      "onValueChange",
      "(value: string) => void",
      "—",
      "Yeni bir öğe açılınca kimliğiyle çağrılır.",
    ),
    colorProp(
      "barColor",
      "#1b1830",
      "Çubuğun rengi. İkonlar ve yazı buna göre açık ya da koyu olur.",
    ),
    docProp(
      "background",
      "string",
      "açık öğenin soluk tonu",
      'Zemin: herhangi bir CSS rengi ya da çubuğu kendi sayfanın üzerine koymak için "transparent".',
    ),
    boolProp("headline", true, "Açık öğenin adını çubuğun arkasına dev harflerle yazar."),
    boolProp(
      "autoPlay",
      false,
      "Kullanıcı dokunana ya da odaklanana kadar öğeleri sırayla gezdirir.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "password-strength",
  title: "Password Strength",
  original: "Parola Gücü Ölçer",
  exportName: "PasswordStrength",
  type: "CSS",
  category: "Form",
  description:
    "Parola güçlendikçe alanın kenarındaki ışık kırmızıdan yeşile dönerek çevreyi dolaşır; tur tamamlanınca kilit kapanır. Puan yalnızca tarayıcıda hesaplanır, parola bileşenin dışına hiç verilmez.",
  hint: "Alana bir parola yaz; göz düğmesiyle yazdığını göster ya da gizle.",
  Component: lazy(() =>
    import("../../components/forms/PasswordStrength").then((m) => ({
      default: m.PasswordStrength,
    })),
  ),
  props: [
    textProp("name", "password", "Girdinin, içinde bulunduğu formdaki adı."),
    numberProp("minLength", 10, [4, 24, 1], "Parolanın en az kaç karakter olması gerektiği."),
    boolProp("required", false, "Alan boşken formun gönderilmesini engeller."),
    docProp(
      "labels",
      "Partial<PasswordStrengthLabels>",
      "İngilizce metinler",
      "Alan adı, seviye adları ve ipuçları gibi tüm metinler; yalnızca değiştirmek istediklerini ver.",
    ),
    docProp(
      "colors",
      "[string, string, string, string]",
      "kırmızı, turuncu, sarı, yeşil",
      "Zayıf, orta, iyi ve güçlü seviyelerinin renkleri.",
    ),
    colorProp("background", "#1a1d23", "Arka plan rengi."),
    boolProp(
      "autoPlay",
      false,
      "Ziyaretçi alanı kullanana kadar parola yazılışını canlandırır; gerçek girdi boş kalır.",
    ),
    docProp(
      "onStrengthChange",
      "(score: 0 | 1 | 2 | 3 | 4) => void",
      "—",
      "Puan değişince yeni puanla çağrılır. Parolanın kendisi verilmez.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

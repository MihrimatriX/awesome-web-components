import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "wave-input",
  title: "Wave Input",
  original: "Dalgalı Metin Alanı",
  exportName: "WaveInput",
  type: "DOM",
  category: "Form",
  description:
    "Odaklanınca etiketi harf harf dalgalanarak yükselen metin alanları. Alttaki çizgi gergin bir tel gibidir: tıkladığın noktadan salınır, yazdığın her harfle yeniden titrer.",
  hint: "Bir alana tıkla ve yazmaya başla. E-postayı yarım bırakırsan hata görünümü çıkar.",
  Component: lazy(() =>
    import("../../components/forms/WaveInput").then((m) => ({ default: m.WaveInput })),
  ),
  props: [
    textProp("heading", "Swim with us", "Alanların üstündeki başlık. Boş bırakılırsa görünmez."),
    docProp(
      "fields",
      "WaveInputFieldItem[]",
      "3 örnek alan",
      "Alanlar: name, label ve isteğe bağlı type, required, autoComplete, example, invalidText, error.",
    ),
    docProp("value", "Record<string, string>", "—", "Metinleri dışarıdan yönetmek için."),
    docProp("defaultValue", "Record<string, string>", "{}", "Alanların başlangıç metinleri."),
    docProp(
      "onValueChange",
      "(value: Record<string, string>, name: string) => void",
      "—",
      "Her değişiklikte bütün metinlerle ve değişen alanın adıyla çağrılır.",
    ),
    docProp(
      "colors",
      "[string, string]",
      "deniz mavisi, pembe",
      "Odaktaki etiketin ve çizginin ilk ve son rengi.",
    ),
    colorProp("errorColor", "#c8203c", "Hata rengi."),
    colorProp("color", "#0c3847", "Yazı rengi."),
    colorProp("background", "#e2f2f4", "Zemin rengi."),
    boolProp(
      "autoPlay",
      false,
      "Kullanıcı gelene kadar alanlar dolduruluyormuş gibi gösterir. Gerçek alanlar boş kalır.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

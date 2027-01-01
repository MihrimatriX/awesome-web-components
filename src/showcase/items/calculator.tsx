import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "calculator",
  title: "Calculator",
  original: "Hesap Makinesi",
  exportName: "Calculator",
  type: "CSS",
  category: "Form",
  description:
    "Basınca çöken tuşları, yazarken sonucu gösteren ekranı ve biten işlemleri basan kâğıt şeridi olan bir masa hesap makinesi. Kesirli sayıları tam hesaplar: 0.1 + 0.2 gerçekten 0.3 eder.",
  hint: "Tuşlara tıkla ya da klavyeden yaz; Enter eşittir, Esc temizler. Şeritteki bir satıra tıklayınca sonucu yeniden kullanırsın.",
  Component: lazy(() =>
    import("../../components/forms/Calculator").then((m) => ({ default: m.Calculator })),
  ),
  props: [
    docProp(
      "onResult",
      "(result: number, sum: string) => void",
      "—",
      "Eşittir tuşundan sonra sonuçla ve işlemin yazılı haliyle çağrılır.",
    ),
    colorProp("color", "#ee4f34", "Eşittir tuşunun rengi."),
    colorProp("bodyColor", "#f2e8d5", "Kasanın rengi."),
    colorProp("background", "#f4b53f", "Arka planın rengi."),
    selectProp("decimal", ".", [".", ","], "Tuşta ve ekranda kullanılan ondalık işareti."),
    boolProp(
      "autoPlay",
      false,
      "Biri hesap makinesini kullanana kadar tuşlara kendiliğinden basar.",
    ),
    docProp(
      "labels",
      "Partial<CalculatorLabels>",
      "İngilizce metinler",
      "Tuşların ekran okuyucudaki adları ve hata metinleri; yalnızca değiştirmek istediklerini ver.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

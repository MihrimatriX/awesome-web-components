import { lazy } from "react";
import { colorProp, interactiveDoc, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "heart-rain",
  title: "Heart Rain",
  original: "Kalp Yağmuru",
  exportName: "HeartRain",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Cam gibi parlayan büyük bir kalp atar ve her atışta etrafa küçük kalpler saçar. Kalpler döne döne yağar, yere değince minik parçalara ayrılır.",
  hint: "Tıkla, dokun ya da Enter'a bas: kalp daha güçlü atar ve bir avuç kalp daha fırlatır.",
  Component: lazy(() =>
    import("../../components/effects/HeartRain").then((m) => ({ default: m.HeartRain })),
  ),
  props: [
    colorProp("color", "#ff1744", "Kalplerin rengi."),
    colorProp("background", "#ffc9d4", "Kalplerin bulunduğu ortamın rengi."),
    numberProp(
      "rate",
      26,
      [0, 60, 1],
      "Saniyede çıkan küçük kalp sayısı. Küçük kutularda ve düşük kalitede azalır.",
    ),
    numberProp("bpm", 58, [20, 160, 1], "Kalbin dakikadaki atış sayısı."),
    textProp(
      "buttonLabel",
      "Send more hearts",
      "Sahneyi kaplayan düğmenin ekran okuyucuya okunan adı.",
    ),
    interactiveDoc("Tıklama, dokunma ve klavye ile yeni kalpler gönderir."),
  ],
};

export default item;

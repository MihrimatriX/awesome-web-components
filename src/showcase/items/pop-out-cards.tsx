import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "pop-out-cards",
  title: "Pop Out Cards",
  original: "Çerçeveden Fırlayan Kartlar",
  exportName: "PopOutCards",
  type: "CSS",
  category: "Kart",
  description:
    "Kart geriye yatar, içindeki roket, tilki ya da balon çerçeveden çıkıp sana doğru yükselir, başlık da yukarı kayar. Çizimlerin hepsi SVG'dir; yerlerine kendi görsellerini koyabilirsin.",
  hint: "Bir kartın üzerine gel, dokun ya da Tab tuşuyla odaklan.",
  Component: lazy(() =>
    import("../../components/cards/PopOutCards").then((m) => ({ default: m.PopOutCards })),
  ),
  props: [
    docProp(
      "cards",
      "PopOutCard[]",
      "3 kart",
      "Kartlar: title, subject (yükselen çizim), isteğe bağlı text, background, scene, color ve href.",
    ),
    numberProp("lean", 32, [0, 50, 1], "Kalkan kartın geriye yatma açısı (derece)."),
    colorProp("background", "#f3e9dc", "Kartların arkasındaki renk."),
    boolProp("autoPlay", true, "Biri kullanana kadar kartları sırayla kaldırır."),
    docProp(
      "onSelect",
      "(card, index) => void",
      "—",
      "Bir kart seçildiğinde çağrılır. Dokunmatik ekranda ilk dokunuş yalnızca kartı kaldırır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "scroll-spy-nav",
  title: "Scroll Spy Nav",
  original: "Kaydırmayı İzleyen Menü",
  exportName: "ScrollSpyNav",
  type: "DOM",
  category: "Menü",
  description:
    "Sayfa kaydıkça menüdeki sekme okunan bölüme geçer ve ters kavisli köşelerle ona bağlanır. Yeni bölümün rengi sekmenin içinde alttan yükselir.",
  hint: "Kutunun içinde kaydır ya da menüden bir bölüme tıkla.",
  Component: lazy(() =>
    import("../../components/navigation/ScrollSpyNav").then((m) => ({ default: m.ScrollSpyNav })),
  ),
  props: [
    docProp(
      "sections",
      "ScrollSpyNavSection[]",
      "5 örnek bölüm",
      "Bölümler: label, color ve isteğe bağlı title, text, ink, content.",
    ),
    textProp("logo", "Nordlys", "Çubuğun solundaki yazı; herhangi bir React düğümü de olabilir."),
    colorProp("navColor", "#15171c", "Menü çubuğunun arka planı."),
    boolProp("autoPlay", true, "Kullanıcı dokunana kadar bölümleri sırayla gezer."),
    docProp(
      "onActiveChange",
      "(index: number) => void",
      "—",
      "Etkin bölüm değişince sıra numarasıyla çağrılır.",
    ),
  ],
  shared: ["paused"],
};

export default item;

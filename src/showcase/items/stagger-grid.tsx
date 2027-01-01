import { lazy } from "react";
import { colorProp, docProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "stagger-grid",
  title: "Stagger Grid",
  original: "Dans Eden Noktalar",
  exportName: "StaggerGrid",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Binlerce renkli nokta sırayla halka, ızgara, patlama ve sarmal biçimini alır. Hareket bir noktadan başlar ve dalga gibi yayılır; her nokta sırası gelince yerinden kalkar.",
  hint: "Herhangi bir yere tıkla ya da dokun: sıradaki biçim oradan başlar. Noktalar imlecin önünden de çekilir.",
  Component: lazy(() =>
    import("../../components/canvas/StaggerGrid").then((m) => ({ default: m.StaggerGrid })),
  ),
  props: [
    numberProp(
      "dots",
      3000,
      [300, 6000, 100],
      "Nokta sayısı. Küçük kutularda kalite ayarına göre azaltılır.",
    ),
    docProp(
      "colors",
      "string[]",
      '["#ff2f6d", "#ff8a1f", "#ffe14d", …]',
      "Noktaların geçtiği renkler. Son renk yeniden ilkine bağlanır.",
    ),
    colorProp("background", "#0d0a1c", "Arka plan rengi."),
    docProp(
      "formations",
      '("ring" | "grid" | "burst" | "spiral")[]',
      '["ring", "grid", "burst", "spiral"]',
      "Noktaların sırayla aldığı biçimler. Tek biçim verilirse onda kalırlar.",
    ),
    numberProp(
      "interval",
      3.6,
      [0, 12, 0.2],
      "Kendiliğinden biçim değiştirme aralığı (saniye, en az 2). 0 olursa yalnızca tıklayınca değişir.",
    ),
    interactiveDoc("Tıklayınca sıradaki biçime geçer, noktalar imleçten kaçar."),
  ],
};

export default item;

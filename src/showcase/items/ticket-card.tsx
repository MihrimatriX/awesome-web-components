import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "ticket-card",
  title: "Ticket Card",
  original: "Bilet Kart",
  exportName: "TicketCard",
  type: "SVG",
  category: "Kart",
  description:
    "Köşeleri içe doğru oyulmuş biletler: iç çerçeve aynı şekli izler, ortada yalnızca dış çizgisi görünen büyük bir numara durur. Üzerine gelinen bilet eğilir ve numarası alttan yukarı renkle dolar; seçilen bilete kontrol deliği açılır.",
  hint: "Biletlerin üzerinde gezin, birini seçmek için tıkla.",
  Component: lazy(() =>
    import("../../components/cards/TicketCard").then((m) => ({ default: m.TicketCard })),
  ),
  props: [
    docProp(
      "items",
      "TicketItem[]",
      "3 bilet",
      "Biletler (1-4 adet): { label, title, text, color }.",
    ),
    colorProp("paperColor", "#fffaf0", "Bilet kâğıdının rengi."),
    colorProp("inkColor", "#26313b", "Yazıların ve çizgilerin rengi."),
    textProp(
      "background",
      "radial-gradient(90% 120% at 50% 0%, #3b4a58, #1a222a)",
      'Biletlerin arkasındaki CSS zemini. "transparent" da olabilir.',
    ),
    boolProp("autoPlay", true, "Biri üzerine gelene kadar biletleri sırayla kaldırır."),
    docProp("value", "number | null", "—", "Seçili biletin sırası (kontrollü kullanım)."),
    docProp("defaultValue", "number | null", "null", "Başlangıçta seçili olan bilet."),
    docProp(
      "onValueChange",
      "(index: number | null) => void",
      "—",
      "Seçim değişince çağrılır; seçim kaldırılınca null gelir.",
    ),
  ],
  shared: ["paused"],
};

export default item;

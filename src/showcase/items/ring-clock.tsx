import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "ring-clock",
  title: "Ring Clock",
  original: "Halkalı Neon Saat",
  exportName: "RingClock",
  type: "SVG",
  category: "Saat ve sayaç",
  description:
    "Saat, dakika ve saniye için üç neon kadran: çizgiler değere kadar yanar, ucunda parlak bir boncuk ilerler. Boncuk 59'dan 0'a geri sarmadan, hep saat yönünde geçer.",
  hint: "12 saat biçimini dene: saat kadranında AM/PM görünür.",
  Component: lazy(() =>
    import("../../components/clocks/RingClock").then((m) => ({ default: m.RingClock })),
  ),
  props: [
    docProp(
      "value",
      "Date | string | number",
      "şimdi",
      "Sabit bir saat gösterir. Verilmezse canlı akar; tüm saatler tek bir zamanlayıcıyı paylaşır.",
    ),
    boolProp("use24HourClock", true, "24 saat / 12 saat biçimi."),
    boolProp("showSeconds", true, "Saniye kadranını gösterir."),
    {
      name: "timeZone",
      type: "string",
      defaultLabel: "ziyaretçinin bölgesi",
      defaultValue: "",
      description: 'IANA saat dilimi, ör. "Europe/Istanbul" veya "America/New_York".',
      control: { kind: "text" },
    },
    colorProp("hourColor", "#ff3d8b", "Saat kadranının rengi."),
    colorProp("minuteColor", "#ffd23f", "Dakika kadranının rengi."),
    colorProp("secondColor", "#2bf58a", "Saniye kadranının rengi."),
    docProp(
      "labels",
      "string[]",
      '["Hours", "Minutes", "Seconds"]',
      "Kadranların içindeki yazılar: saat, dakika, saniye sırasıyla.",
    ),
  ],
  shared: [],
};

export default item;

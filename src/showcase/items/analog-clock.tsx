import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "analog-clock",
  title: "Analog Clock",
  original: "Analog Duvar Saati",
  exportName: "AnalogClock",
  type: "SVG",
  category: "Saat ve sayaç",
  description:
    "Yumuşak gölgeli, kabartma bir duvar saati: saniye ibresi kadranda kayarak döner, altındaki küçük dijital pencere aynı saati rakamla gösterir. Geniş kutularda yan yatıp masa saatine dönüşür.",
  hint: "Koyu temayı aç; dijital penceredeki rakamlar vurgu renginde parlar.",
  Component: lazy(() =>
    import("../../components/clocks/AnalogClock").then((m) => ({ default: m.AnalogClock })),
  ),
  props: [
    selectProp("theme", "light", ["light", "dark"], "Açık alçı ya da koyu grafit görünüm."),
    colorProp("accent", "#ff5a3c", "Saniye ibresinin ve koyu temadaki dijital rakamların rengi."),
    boolProp("sweep", true, "Saniye ibresi kayarak döner. Kapalıyken saniyede bir adım atar."),
    boolProp("numerals", true, "Kadranda 1'den 12'ye kadar rakamları gösterir."),
    boolProp("showSeconds", true, "Saniye ibresini ve penceredeki saniyeyi gösterir."),
    boolProp("use24HourClock", true, "Dijital pencerede 24 saat / 12 saat biçimi."),
    {
      name: "timeZone",
      type: "string",
      defaultLabel: "ziyaretçinin bölgesi",
      defaultValue: "",
      description: 'IANA saat dilimi, ör. "Europe/Istanbul" veya "America/New_York".',
      control: { kind: "text" },
    },
    docProp(
      "value",
      "Date | string | number",
      "şimdi",
      "Sabit bir saat gösterir. Verilmezse canlı akar; tüm saatler tek bir zamanlayıcıyı paylaşır.",
    ),
  ],
  shared: [],
};

export default item;

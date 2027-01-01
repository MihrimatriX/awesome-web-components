import { lazy } from "react";
import { boolProp, docProp, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "sticky-notes",
  title: "Sticky Notes",
  original: "Yapışkan Notlar",
  exportName: "StickyNotes",
  type: "DOM",
  category: "Form",
  description:
    "Mantar panoya yapışan, köşesi kıvrık renkli notlar. Bloktan yeni not al, üstüne yaz, sürükleyip yerleştir, rengini değiştir ya da söküp at; notlar hiçbir yere kaydedilmez.",
  hint: "Bir nota tıklayıp yaz, sonra tutup sürükle. Klavyede Tab ile nota gel: ok tuşları taşır, Enter yazdırır, Delete siler.",
  Component: lazy(() =>
    import("../../components/forms/StickyNotes").then((m) => ({ default: m.StickyNotes })),
  ),
  props: [
    docProp(
      "notes",
      "StickyNote[]",
      "—",
      "Notları kendin tutuyorsan liste: id, text, color ve panodaki yeri 0–1 arasında veren x, y.",
    ),
    docProp(
      "defaultNotes",
      "StickyNote[]",
      "5 örnek not",
      "Notları bileşen tutarken başlangıçtaki notlar.",
    ),
    docProp(
      "onNotesChange",
      "(notes: StickyNote[]) => void",
      "—",
      "Not eklenince, taşınınca, yazılınca, rengi değişince ya da silinince yeni listeyle çağrılır. Kaydetmek istersen yeri burası.",
    ),
    docProp(
      "colors",
      "string[]",
      "5 renk",
      "Kâğıt renkleri; her renk için tepside bir blok durur.",
    ),
    selectProp("board", "cork", ["cork", "paper"], "Notların yapıştığı yüzey: mantar ya da kâğıt."),
    numberProp("maxLength", 140, [20, 300, 10], "Bir nota en fazla kaç karakter yazılabileceği."),
    boolProp(
      "autoPlay",
      false,
      "Biri panoyu kullanana kadar birkaç notu kendiliğinden taşır ve renklendirir.",
    ),
    docProp(
      "labels",
      "Partial<StickyNotesLabels>",
      "İngilizce metinler",
      "Boş not yazısı, düğme adları ve ekran okuyucu metinleri; yalnızca değiştirmek istediklerini ver.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

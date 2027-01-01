import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "smiley-toggle",
  title: "Smiley Toggle",
  original: "Gülen Yüz Anahtarı",
  exportName: "SmileyToggle",
  type: "CSS",
  category: "Form",
  description:
    "Topuzu bir yüz olan anahtar. Kapalıyken somurtur; açılınca karşıya yuvarlanır, gözlerini kırpar ve sırıtır. Zemin ve ray da ruh hâline göre renk değiştirir.",
  hint: "Anahtara tıkla ya da boşluk tuşuna bas; imleci gezdirince gözler onu izler.",
  Component: lazy(() =>
    import("../../components/forms/SmileyToggle").then((m) => ({ default: m.SmileyToggle })),
  ),
  props: [
    docProp("checked", "boolean", "—", "Anahtarın durumu; verilirse durumu sen yönetirsin."),
    docProp("defaultChecked", "boolean", "false", "Başlangıçta açık olup olmadığı."),
    docProp(
      "onCheckedChange",
      "(checked: boolean) => void",
      "—",
      "Biri anahtarı çevirince yeni durumla çağrılır.",
    ),
    textProp("label", "Good mood", "Ekran okuyucuların söylediği ad."),
    textProp("onLabel", "All smiles", "Açıkken altta görünen yazı; boş bırakılırsa gösterilmez."),
    textProp(
      "offLabel",
      "Not today",
      "Kapalıyken altta görünen yazı; boş bırakılırsa gösterilmez.",
    ),
    colorProp("onColor", "#22c07a", "Açıkken rayın rengi."),
    colorProp("offColor", "#ff5d55", "Kapalıyken rayın rengi."),
    colorProp("faceColor", "#ffd140", "Yüzün rengi."),
    colorProp("textColor", "#4b2b33", "Alttaki yazının ve odak çerçevesinin rengi."),
    colorProp("background", "#fff7ee", "Arka plan; her CSS arka planı olur."),
    docProp("name", "string", "—", "Formdaki onay kutusunun adı; açıkken “on” değeri gönderilir."),
    boolProp("disabled", false, "Anahtarı kullanıma kapatır."),
    boolProp(
      "autoPlay",
      false,
      "Biri kullanana kadar kendiliğinden açılıp kapanır; bu sırada onCheckedChange çağrılmaz.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

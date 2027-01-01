import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "coffee-toggle",
  title: "Coffee Toggle",
  original: "Kahve Anahtarı",
  exportName: "CoffeeToggle",
  type: "CSS",
  category: "Form",
  description:
    "Topuzu, tabağında duran bir fincanın kuş bakışı görünüşü olan anahtar. Açılınca fincan tepside kayar, kahveyle dolar ve buharı tüter; kapanınca boşalır, arkasında halka lekesi kalır.",
  hint: "Fincana tıkla ya da Tab ile seçip boşluk tuşuna bas.",
  Component: lazy(() =>
    import("../../components/forms/CoffeeToggle").then((m) => ({ default: m.CoffeeToggle })),
  ),
  props: [
    docProp(
      "checked",
      "boolean",
      "—",
      "Fincanın dolu olup olmadığı; verilirse durumu sen yönetirsin.",
    ),
    docProp("defaultChecked", "boolean", "false", "Başlangıçta dolu olup olmadığı."),
    docProp(
      "onCheckedChange",
      "(checked: boolean) => void",
      "—",
      "Biri anahtarı çevirince yeni durumla çağrılır.",
    ),
    textProp("label", "Coffee", "Ekran okuyucuların söylediği ad."),
    textProp(
      "onLabel",
      "Freshly brewed",
      "Açıkken altta görünen yazı; boş bırakılırsa gösterilmez.",
    ),
    textProp(
      "offLabel",
      "Time for a refill",
      "Kapalıyken altta görünen yazı; boş bırakılırsa gösterilmez.",
    ),
    colorProp("onColor", "#b24a26", "Açıkken tepsinin rengi."),
    colorProp("offColor", "#9c8b7c", "Kapalıyken tepsinin rengi."),
    colorProp("cupColor", "#fffaf1", "Fincanın ve tabağın rengi."),
    colorProp("textColor", "#4a2410", "Alttaki yazının ve odak çerçevesinin rengi."),
    docProp("background", "string", "sıcak bej geçiş", "Arkadaki masa; her CSS arka planı olur."),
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

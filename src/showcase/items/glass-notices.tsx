import { lazy } from "react";
import { boolProp, docProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "glass-notices",
  title: "Glass Notices",
  original: "Cam Bildirimler",
  exportName: "GlassNotices",
  type: "CSS",
  category: "Kart",
  description:
    "Gün batımının önünde havada duran, buzlu camdan eğik bir bildirim yığını. Üzerine gelince bildirimler doğrulup okunaklı bir listeye dönüşür; yenisi üstten süzülür, kapatılan yana kayıp gider.",
  hint: "Yığının üzerine gel ya da dokun, sonra çarpı düğmesiyle bir bildirimi kapat.",
  Component: lazy(() =>
    import("../../components/cards/GlassNotices").then((m) => ({ default: m.GlassNotices })),
  ),
  props: [
    docProp(
      "items",
      "GlassNotice[]",
      "4 örnek bildirim",
      "En yenisi başta olacak şekilde bildirimler: id, title ve isteğe bağlı text, time, icon, color. Listeye eklenen süzülerek gelir, çıkarılan kayarak gider.",
    ),
    docProp(
      "onDismiss",
      "(item: GlassNotice) => void",
      "—",
      "Bir bildirim kapatılınca çağrılır. Bildirim kendiliğinden gizlenir; kalıcı olması için onu items listesinden de çıkar.",
    ),
    docProp(
      "onSelect",
      "(item: GlassNotice) => void",
      "—",
      "Bir bildirime tıklanınca çağrılır. Verilmezse bildirimler düz yazıdır.",
    ),
    docProp(
      "background",
      "string",
      "çizilmiş akşam manzarası",
      "Manzaranın yerine geçecek herhangi bir CSS background değeri: renk, gradyan ya da resim.",
    ),
    textProp("dismissLabel", "Dismiss", "Kapatma düğmelerinin ekran okuyuculara okunan adı."),
    textProp("emptyText", "All caught up", "Hiç bildirim kalmayınca görünen yazı."),
    boolProp(
      "autoPlay",
      false,
      "Kullanıcı dokunana ya da odaklanana kadar yığını kendiliğinden açıp kapatır.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

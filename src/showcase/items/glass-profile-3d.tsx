import { lazy } from "react";
import { docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "glass-profile-3d",
  title: "3D Glass Profile",
  original: "3D Cam Profil Kartı",
  exportName: "GlassProfile3D",
  type: "CSS",
  category: "Kart",
  description:
    "Parlak bir renk geçişinin önünde duran, kenarları ışığı kıran kalın bir cam profil kartı. İmlece doğru döner; fotoğraf, yazı ve düğme camın önünde farklı derinliklerde yüzer.",
  hint: "İmleci kartın çevresinde gezdir, sonra düğmeye bas.",
  Component: lazy(() =>
    import("../../components/cards/GlassProfile3D").then((m) => ({ default: m.GlassProfile3D })),
  ),
  props: [
    textProp("name", "Mira Solen", "Karttaki ad."),
    textProp("jobTitle", "Motion Designer", "Adın altındaki satır."),
    docProp(
      "avatar",
      "ReactNode",
      "soyut portre",
      "Yuvarlak çerçevenin içi: fotoğraf, çizim ya da baş harfler.",
    ),
    docProp("stats", "{ label, value }[]", "3 değer", "En çok üç sayı; boş liste satırı gizler."),
    textProp("actionLabel", "Follow", "Düğmenin yazısı; boş bırakılırsa düğme kalkar."),
    textProp(
      "actionActiveLabel",
      "Following",
      "Basıldıktan sonraki yazı; boşsa düğme basılı kalmaz.",
    ),
    docProp(
      "onAction",
      "(active: boolean) => void",
      "—",
      "Düğmeye her basışta yeni durumla çağrılır.",
    ),
    docProp("colors", "string[]", "4 renk", "Camın arkasındaki geçişin renkleri; açık tonlar seç."),
    numberProp("tilt", 18, [0, 30, 1], "İmlece doğru en büyük eğim (derece)."),
    numberProp("thickness", 1.6, [0, 2.5, 0.1], "Camın kalınlığı."),
  ],
  shared: ["paused"],
};

export default item;

import { lazy } from "react";
import { boolProp, colorProp, interactiveDoc, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "face-scan",
  title: "Face Scan",
  original: "Yüz Tarama",
  exportName: "FaceScan",
  type: "Canvas",
  category: "Çizim",
  description:
    "Noktalardan oluşan üç boyutlu bir yüzün üzerinden ışık çubuğu geçer; geçtiği yerlerde noktalar parlayan üçgenlere, dönüşte yeniden noktalara dönüşür. Yalnızca süstür: kamera kullanmaz, kimseyi tanımaz.",
  hint: "İmleci kutunun üzerinde gezdir, yüz o yöne dönsün.",
  Component: lazy(() =>
    import("../../components/illustrations/FaceScan").then((m) => ({ default: m.FaceScan })),
  ),
  props: [
    colorProp("color", "#62e8ff", "Noktaların, üçgenlerin ve ölçü işaretlerinin rengi."),
    colorProp("accentColor", "#ff4fa3", "Işık çubuğunun ve o anda dokunduğu yerlerin rengi."),
    colorProp("background", "#1b0f4d", "Yüzün arkasındaki renk."),
    boolProp("marks", true, "Yandaki cetvelleri, derinlik değerlerini ve durum yazısını gösterir."),
    textProp("scanningText", "Scanning", "Tarama sürerken yazan metin; yanına yüzde eklenir."),
    textProp("doneText", "Face mapped", "Yüzün tamamı üçgenlere dönünce yazan metin."),
    interactiveDoc("Yüz, imlecin veya parmağın olduğu yöne döner."),
  ],
  shared: ["speed", "quality", "paused"],
};

export default item;

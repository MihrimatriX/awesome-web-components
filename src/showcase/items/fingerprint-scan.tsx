import { lazy } from "react";
import { colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "fingerprint-scan",
  title: "Fingerprint Scan",
  original: "Parmak İzi Tarama",
  exportName: "FingerprintScan",
  type: "SVG",
  category: "Çizim",
  description:
    "Işık çizgisi geçtikçe parmak izinin çizgileri renklenir, ardından onay ya da hata işareti belirir. Yalnızca görseldir: parmak izi okumaz, kimlik doğrulamaz.",
  hint: "status değerini değiştirerek üç durumu tek tek gör.",
  Component: lazy(() =>
    import("../../components/illustrations/FingerprintScan").then((m) => ({
      default: m.FingerprintScan,
    })),
  ),
  props: [
    {
      name: "status",
      type: '"scanning" | "success" | "error"',
      defaultLabel: "—",
      defaultValue: "",
      description:
        "Gösterilecek durum; gerçek kontrolü yapan kodun belirler. Boş bırakılırsa üç durumu da gezen bir demo oynar.",
      control: { kind: "select", options: ["", "scanning", "success", "error"] },
    },
    docProp(
      "labels",
      "{ scanning?, success?, error? }",
      '"Scanning…", "Verified", "Try again"',
      "Her durumda izin altında yazan metin.",
    ),
    colorProp("color", "#5b3df5", "Taranmış çizgilerin rengi."),
    colorProp("accentColor", "#ff3f8e", "Işık çizgisinin ve yeni geçtiği yerlerin rengi."),
    colorProp("successColor", "#0c7f43", "Onay durumunun rengi."),
    colorProp("errorColor", "#d92d3c", "Hata durumunun rengi."),
    colorProp("background", "#f1eeff", "İzin arkasındaki yüzeyin rengi."),
  ],
  shared: ["speed", "paused"],
};

export default item;

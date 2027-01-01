import { lazy } from "react";
import {
  colorProp,
  docProp,
  interactiveDoc,
  numberProp,
  type ShowcaseItem,
  selectProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "pixel-image",
  title: "Pixel Image",
  original: "Piksel Görsel",
  exportName: "PixelImage",
  type: "Canvas",
  category: "Görsel",
  description:
    "Bulut gibi dağılmış binlerce renkli piksel uçarak bir resim oluşturur. Sonraki resim aynı piksellerden kurulur: her piksel kendi parlaklığına yakın bir yere gider.",
  hint: "İmleci ya da parmağını resmin üzerinde gezdirip pikselleri it; sonraki resim için tıkla, dokun veya Enter'a bas.",
  Component: lazy(() =>
    import("../../components/images/PixelImage").then((m) => ({ default: m.PixelImage })),
  ),
  props: [
    docProp(
      "images",
      "readonly ImageItem[]",
      "6 hazır manzara",
      "Sırayla gösterilecek resimler. Başka siteden gelenler CORS izni yoksa daha az sayıda ama daha iri pikselle çizilir; yüklenemeyenin yerine hazır bir manzara gelir.",
    ),
    numberProp("pixelSize", 4, [2, 16, 1], "Bir pikselin orta boy bir kutudaki kenar uzunluğu."),
    numberProp(
      "pushRadius",
      70,
      [0, 200, 5],
      "İmlecin pikselleri ittiği alanın piksel cinsinden yarıçapı.",
    ),
    numberProp(
      "interval",
      6,
      [0, 20, 1],
      "Tamamlanan resmin, sonrakine kendiliğinden geçmeden önce bekleyeceği saniye. 0 otomatik geçişi kapatır.",
    ),
    selectProp(
      "fit",
      "cover",
      ["cover", "contain"],
      "Resim kutuyu kırpılarak doldurur ya da tamamı görünür.",
    ),
    colorProp("background", "#0b0d14", "Resmin arkasındaki renk."),
    interactiveDoc("İmleçle itmeyi ve tıklayarak resim değiştirmeyi açar."),
    docProp("index", "number", "—", "Gösterilen resmi dışarıdan yönetmek için sıra numarası."),
    docProp("defaultIndex", "number", "0", "Başlangıçta gösterilecek resim."),
    docProp("onIndexChange", "(index: number) => void", "—", "Resim değişince çağrılır."),
  ],
};

export default item;

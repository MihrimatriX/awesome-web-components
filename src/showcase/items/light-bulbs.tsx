import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "light-bulbs",
  title: "Light Bulbs",
  original: "Ampuller",
  exportName: "LightBulbs",
  type: "DOM",
  category: "Çizim",
  description:
    "Tuğla duvarın önünde bir ipe dizili cam ampuller. Yanan her ampulün sıcak ışığı duvara yayılır; ana anahtar hepsini domino gibi art arda yakıp söndürür.",
  hint: "İmleci ampullerin üzerinde gezdir, kalıcı yakmak için tıkla. Klavyede Tab ile gez, Enter ya da Boşluk ile aç kapat.",
  Component: lazy(() =>
    import("../../components/effects/LightBulbs").then((m) => ({ default: m.LightBulbs })),
  ),
  props: [
    numberProp("count", 7, [2, 12, 1], "İpteki ampul sayısı."),
    docProp(
      "value",
      "boolean[]",
      "—",
      "Ampulleri dışarıdan yönetirken soldan sağa hangilerinin yandığı.",
    ),
    docProp("defaultValue", "boolean[]", "çoğu açık", "Başlangıçta hangi ampullerin yandığı."),
    docProp(
      "onValueChange",
      "(value: boolean[]) => void",
      "—",
      "Her değişiklikten sonra bütün ampullerin durumuyla çağrılır.",
    ),
    docProp(
      "onToggle",
      "(index: number, on: boolean) => void",
      "—",
      "Tek bir ampul yanıp söndüğü anda çağrılır; tıklama sesi çalmak için uygundur.",
    ),
    colorProp("color", "#ffab45", "Işığın rengi."),
    colorProp("wall", "#c9765a", "Tuğlaların tam ışıktaki rengi."),
    numberProp(
      "stagger",
      110,
      [0, 500, 10],
      "Ana anahtara basılınca bir ampulden ötekine geçen süre (ms).",
    ),
    boolProp("autoPlay", false, "Kullanıcı dokunana ya da odaklanana kadar anahtarlarla oynar."),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

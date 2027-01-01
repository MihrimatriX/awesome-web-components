import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "drag-drop-slots",
  title: "Drag & Drop Slots",
  original: "Sürükle Bırak Yuvaları",
  exportName: "DragDropSlots",
  type: "DOM",
  category: "Oyun",
  description:
    "Yan yana yuvalar arasında taşınan ışıklı bloklar. Blok hareket ederken hafifçe esner, altındaki yuva parlar; bırakınca yerine yaylanır, yuva doluysa iki blok yer değiştirir.",
  hint: "Bir bloğu başka bir yuvaya sürükle. Dokunup sonra yuvaya dokunmak ya da Boşluk ve ok tuşları da olur.",
  Component: lazy(() =>
    import("../../components/games/DragDropSlots").then((m) => ({ default: m.DragDropSlots })),
  ),
  props: [
    numberProp("slots", 5, [2, 10, 1], "Yuva sayısı. Blok sayısından az olamaz."),
    docProp(
      "items",
      "DragDropSlotsItem[]",
      "3 örnek blok",
      "Bloklar: label ve isteğe bağlı id, icon, color.",
    ),
    docProp(
      "value",
      "(string | null)[]",
      "—",
      "Dizilimi dışarıdan yönetirken her yuvanın içeriği: blok kimliği ya da boş yuva için null.",
    ),
    docProp(
      "defaultValue",
      "(string | null)[]",
      "eşit aralıklı",
      "Başlangıç dizilimi. Yazmadığın bloklar boş yuvalara dağıtılır.",
    ),
    docProp(
      "onChange",
      "(order: (string | null)[]) => void",
      "—",
      "Bir blok yer değiştirince tüm yuvaların yeni içeriğiyle çağrılır.",
    ),
    boolProp(
      "swap",
      true,
      "Dolu yuvaya bırakılan blok oradakiyle yer değiştirir. Kapalıyken dolu yuva bloğu geri çevirir.",
    ),
    colorProp("color", "#35f08a", "Kendi rengi olmayan blokların ışığı."),
    colorProp("background", "#16241d", "Arkadaki karanlık zeminin rengi."),
    boolProp(
      "autoPlay",
      false,
      "Kullanıcı üzerine gelene, dokunana ya da odaklanana kadar blokları kendiliğinden gezdirir.",
    ),
    docProp(
      "announce",
      "(event: DragDropSlotsEvent) => string",
      "İngilizce cümleler",
      "Ekran okuyucuya söylenecek cümleyi yazar. Başka bir dil için kullan.",
    ),
    docProp(
      "instructions",
      "string",
      '"Press Space to pick up…"',
      "Her blokta ekran okuyucuya okunan kısa kullanım açıklaması.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

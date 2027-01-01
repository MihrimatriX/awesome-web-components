import { lazy } from "react";
import {
  boolProp,
  colorProp,
  docProp,
  interactiveDoc,
  numberProp,
  type ShowcaseItem,
  selectProp,
} from "../types";

const item: ShowcaseItem = {
  slug: "following-eyes",
  title: "Following Eyes",
  original: "İmleci İzleyen Gözler",
  exportName: "FollowingEyes",
  type: "Canvas",
  category: "İmleç",
  description:
    "Yuvarlak, sevimli yaratıklardan oluşan bir kalabalık imleci gözleriyle izler. Göz kırparlar, imleç burunlarının dibine gelince şaşırırlar, ortalık sakinleşince de birer birer uyuyakalırlar.",
  hint: "İmleci üzerlerinde gezdir, birine tıkla, sonra birkaç saniye hiç kıpırdatma. İmleç yokken tombul bir arı onları oyalar.",
  Component: lazy(() =>
    import("../../components/cursor/FollowingEyes").then((m) => ({ default: m.FollowingEyes })),
  ),
  props: [
    docProp(
      "count",
      "number",
      "kutuya göre",
      "Yaratık sayısı. Verilmezse kutuyu dolduracak kadar çizilir.",
    ),
    docProp("colors", "string[]", "7 renk", "Sırayla dağıtılan kürk renkleri."),
    colorProp("background", "#ffe2bd", "Arkalarındaki duvarın rengi."),
    numberProp(
      "sleepAfter",
      5,
      [1, 30, 1],
      "Hiçbir şey kıpırdamazsa kaç saniye sonra uykuya daldıkları.",
    ),
    selectProp(
      "track",
      "page",
      ["page", "box"],
      "İmleci bütün sayfada mı, yalnızca kutunun içinde mi izledikleri.",
    ),
    boolProp("autoPlay", true, "İmleç dururken izlesinler diye ortalıkta bir arı dolaştırır."),
    interactiveDoc("İmlece ve dokunuşlara tepki verirler."),
  ],
};

export default item;

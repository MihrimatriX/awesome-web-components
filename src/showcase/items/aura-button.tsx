import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "aura-button",
  title: "Aura Button",
  original: "Auralı Buton",
  exportName: "AuraButton",
  type: "DOM + Canvas",
  category: "Buton",
  description:
    "Hap biçimli butonun çevresinde ışık kuyrukları ve kıvılcımlar elips çizerek döner; arkasından geçip önüne çıkar ve yüzeyini aydınlatır. Üzerine gelince aura canlanır, tıklayınca dışarı bir ışık halkası yayılır.",
  hint: "Üzerine gelip biraz bekle, sonra tıkla. Klavyeyle odaklanınca da aynı şekilde canlanır.",
  Component: lazy(() =>
    import("../../components/buttons/AuraButton").then((m) => ({ default: m.AuraButton })),
  ),
  props: [
    textProp("label", "Awaken", "Butonun yazısı."),
    docProp("colors", "string[]", "3 renk", "Işığın renkleri; ilki en güçlü kuyruğun rengidir."),
    colorProp("buttonColor", "#6a1136", "Butonun kendi rengi."),
    colorProp("textColor", "#fff4e2", "Yazı rengi."),
    colorProp("background", "#0e0613", "Arka plan rengi."),
    numberProp("sparks", 80, [0, 200, 5], "Işık kuyruklarından saçılan kıvılcım miktarı."),
    docProp("href", "string", "—", "Verilirse buton yerine bağlantı oluşturur."),
    docProp("onPress", "() => void", "—", "Tıklama, dokunma, Enter veya boşluk tuşuyla çağrılır."),
    boolProp("autoPlay", true, "Kimse kullanmazken de aurayı daha sakin biçimde canlı tutar."),
  ],
  shared: ["speed", "quality", "paused"],
};

export default item;

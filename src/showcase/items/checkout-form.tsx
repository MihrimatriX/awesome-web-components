import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "checkout-form",
  title: "Checkout Form",
  original: "Kartla Ödeme Formu",
  exportName: "CheckoutForm",
  type: "CSS",
  category: "Form",
  description:
    "Yazdıkça dolan, ilk rakamlara göre renk değiştiren ve güvenlik kodu için arkasını dönen canlı bir kart önizlemesi. Yalnızca arayüzdür, hiçbir şeyi saklamaz ya da göndermez; gerçek ödemeler için PCI uyumlu bir ödeme sağlayıcısı gerekir.",
  hint: "Gerçek kart bilgisi girme; örneğin 4242 4242 4242 4242 deneme numarasını kullan. Sonra CVC alanına geç.",
  Component: lazy(() =>
    import("../../components/forms/CheckoutForm").then((m) => ({ default: m.CheckoutForm })),
  ),
  props: [
    docProp(
      "onSubmit",
      "(values: CheckoutFormValues) => unknown",
      "—",
      "Alanlar kontrolden geçince değerlerle çağrılır. Promise döndürürse düğme bekleme, tamam ve hata durumlarını gösterir.",
    ),
    docProp(
      "labels",
      "Partial<CheckoutFormLabels>",
      "İngilizce metinler",
      "Alan adları, örnek değerler, düğme ve hata metinleri; yalnızca değiştirmek istediklerini ver.",
    ),
    colorProp("from", "#4050c8", "Kart türü anlaşılmadan önce kartın ve düğmenin ilk rengi."),
    colorProp("to", "#8a45d6", "Kart türü anlaşılmadan önce kartın ve düğmenin ikinci rengi."),
    boolProp(
      "networkColors",
      true,
      "Kartın renklerini ilk rakamların işaret ettiği türe göre değiştirir.",
    ),
    colorProp("background", "#e6eafc", "Kartın ve formun arkasındaki renk."),
    boolProp(
      "autoPlay",
      false,
      "Ziyaretçi formu kullanana kadar kart üzerinde bir örnek oynatır; girdiler boş kalır.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

import { lazy } from "react";
import { boolProp, colorProp, docProp, type ShowcaseItem, selectProp, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "typing-keyboard",
  title: "Typing Keyboard",
  original: "Kendi Yazan Klavye",
  exportName: "TypingKeyboard",
  type: "DOM",
  category: "Oyun",
  description:
    "Bir cümleyi kendi kendine yazan tombul bir mekanik klavye: basılan tuş çöker, altından ışık sızar, yazı yukarıda belirir. Sen yazmaya başlayınca hız ve doğruluk ölçen küçük bir alıştırmaya dönüşür.",
  hint: "Yazıya tıkla ve kendi klavyenle yaz ya da tuşlara dokun. Cümle bitince Enter'a basıp sonrakine geç.",
  Component: lazy(() =>
    import("../../components/games/TypingKeyboard").then((m) => ({ default: m.TypingKeyboard })),
  ),
  props: [
    {
      ...textProp("text", "", "Yazılacak cümle; dizi verilirse cümleler sırayla gelir."),
      type: "string | string[]",
      defaultLabel: "düzene uygun üç cümle",
    },
    selectProp("layout", "en", ["en", "tr"], "Tuş düzeni: İngilizce ya da Türkçe Q."),
    colorProp("accent", "#ff7a3d", "Basılan tuşun, ışığının ve Enter tuşunun rengi."),
    colorProp(
      "keyColor",
      "#fbf4e6",
      "Harf tuşlarının rengi; diğer tuşlar bu rengin zeminle karışımını alır.",
    ),
    colorProp("background", "#1f6f78", "Klavyenin durduğu zeminin rengi."),
    boolProp("autoPlay", true, "Biri yazmaya başlayana kadar klavye kendi kendine yazar."),
    docProp(
      "labels",
      "{ wpm?, accuracy?, hint?, next?: string }",
      "İngilizce",
      "Yazının altındaki kısa metinler.",
    ),
    docProp(
      "onComplete",
      "(result: { text: string; accuracy: number; wpm: number }) => void",
      "—",
      "Ziyaretçi bir cümleyi bitirince çağrılır; doğruluk yüzdesini ve dakikadaki kelime sayısını alır.",
    ),
  ],
  shared: ["speed", "paused"],
};

export default item;

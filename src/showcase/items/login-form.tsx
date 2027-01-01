import { lazy } from "react";
import { boolProp, colorProp, docProp, numberProp, type ShowcaseItem, selectProp } from "../types";

const item: ShowcaseItem = {
  slug: "login-form",
  title: "Login Form",
  original: "Giriş Formu",
  exportName: "LoginForm",
  type: "CSS",
  category: "Form",
  description:
    "Gün batımında göl manzarasının önünde duran buzlu cam bir giriş paneli; camın arkasından kâğıt fenerler yükselir. Kayıt formu panelin arka yüzündedir; bağlantıya basınca panel döner. Yalnızca arayüzdür: bilgileri saklamaz ya da göndermez, sadece onSubmit ile sana verir.",
  hint: "Alanlara yaz, göz düğmesiyle şifreyi göster, boş göndererek hataları gör. Alttaki bağlantı paneli çevirir.",
  Component: lazy(() =>
    import("../../components/forms/LoginForm").then((m) => ({ default: m.LoginForm })),
  ),
  props: [
    docProp(
      "onSubmit",
      "(values: LoginFormValues) => unknown",
      "—",
      "Alanlar kontrolden geçince değerlerle çağrılır. Promise döndürürse düğme bekleme, tamam ve hata durumlarını gösterir.",
    ),
    docProp(
      "mode",
      '"login" | "register"',
      "—",
      "Görünen yüzü kendin tutuyorsan: giriş ya da kayıt.",
    ),
    selectProp(
      "defaultMode",
      "login",
      ["login", "register"],
      "Yüzü bileşen tutarken başlangıçta görünen taraf.",
    ),
    docProp(
      "onModeChange",
      '(mode: "login" | "register") => void',
      "—",
      "Ziyaretçi paneli çevirince çağrılır.",
    ),
    boolProp("registration", true, "Kayıt tarafını gösterir; kapatınca yalnızca giriş kalır."),
    numberProp("minPassword", 8, [4, 20, 1], "Yeni şifrenin en az kaç karakter olacağı."),
    colorProp("color", "#ffc069", "Düğmenin, bağlantıların ve seçili alanın rengi."),
    docProp("logo", "ReactNode", "Çizilmiş fener", "Panelin köşesindeki kendi işaretin."),
    boolProp(
      "autoPlay",
      false,
      "Biri formu kullanana kadar bir örnek oynatır; gerçek alanlar boş kalır.",
    ),
    docProp(
      "labels",
      "Partial<LoginFormLabels>",
      "İngilizce metinler",
      "Başlık, alan, düğme ve hata metinleri; yalnızca değiştirmek istediklerini ver.",
    ),
  ],
  shared: ["paused"],
  preview: { autoPlay: true },
};

export default item;

import { lazy } from "react";
import { colorProp, docProp, numberProp, type ShowcaseItem, textProp } from "../types";

const item: ShowcaseItem = {
  slug: "todo-list",
  title: "Todo List",
  original: "Yapılacaklar Listesi",
  exportName: "TodoList",
  type: "CSS",
  category: "Form",
  description:
    "Koyu bir panelde, onay işareti kendini çizen ve metnin üstünü satır satır çizen bir yapılacaklar listesi. Eklenen maddeler açılarak gelir, silinenler katlanarak kaybolur; liste hiçbir yere kaydedilmez.",
  hint: "Bir madde yazıp Enter'a bas; işaretle, kalemle düzenle, sil ve alttaki filtreleri dene.",
  Component: lazy(() =>
    import("../../components/forms/TodoList").then((m) => ({ default: m.TodoList })),
  ),
  props: [
    textProp("title", "To do", "Panelin başlığı."),
    docProp(
      "items",
      "TodoListItem[]",
      "—",
      "Listeyi kendin tutuyorsan maddeler: id, text ve isteğe bağlı done.",
    ),
    docProp(
      "defaultItems",
      "TodoListItem[]",
      "5 örnek madde",
      "Listeyi bileşen tutarken başlangıçtaki maddeler.",
    ),
    docProp(
      "onItemsChange",
      "(items: TodoListItem[]) => void",
      "—",
      "Madde eklenince, işaretlenince, düzenlenince ya da silinince yeni listeyle çağrılır. Kaydetmek istersen yeri burası.",
    ),
    colorProp("color", "#4aa3ff", "Vurgu rengi."),
    colorProp("background", "#1b202c", "Panelin arkasındaki renk."),
    numberProp("maxLength", 120, [20, 300, 10], "Bir maddenin en fazla kaç karakter olabileceği."),
    docProp(
      "labels",
      "Partial<TodoListLabels>",
      "İngilizce metinler",
      "Düğme, filtre ve sayaç metinleri; yalnızca değiştirmek istediklerini ver.",
    ),
  ],
  shared: ["paused"],
};

export default item;

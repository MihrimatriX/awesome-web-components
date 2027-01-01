import { lazy } from "react";
import { boolProp, colorProp, interactiveDoc, numberProp, type ShowcaseItem } from "../types";

const item: ShowcaseItem = {
  slug: "stardust-particles",
  title: "Stardust Particles",
  original: "Yıldız Tozu",
  exportName: "StardustParticles",
  type: "Canvas",
  category: "Arka plan",
  description:
    "Lacivert bir derinlikte yavaşça süzülen, yumuşakça parıldayan toz taneleri. Katmanlar farklı hızda kayar, zaman zaman içlerinden biri uzun ışınlarla parlayıp söner.",
  hint: "İmleci gezdir: katmanlar imlece doğru kayar, çevresindeki tozlar aydınlanır.",
  Component: lazy(() =>
    import("../../components/canvas/StardustParticles").then((m) => ({
      default: m.StardustParticles,
    })),
  ),
  props: [
    colorProp(
      "color",
      "#3f7bff",
      "Tozun ana rengi. Komşu tonlar ve arkadaki gece bu renkten türetilir.",
    ),
    numberProp(
      "density",
      1,
      [0.2, 3, 0.1],
      "Tanecik sayısı çarpanı. Temel sayı kutunun alanına göre belirlenir.",
    ),
    numberProp(
      "parallax",
      1,
      [0, 3, 0.1],
      "Katmanların imlece doğru ne kadar kayacağı. Yakındaki tozlar en çok kayar.",
    ),
    boolProp("flares", true, "Zaman zaman bir tanenin yumuşak ışınlarla parlaması."),
    interactiveDoc("İmleç ve dokunma hareketini izler."),
  ],
};

export default item;

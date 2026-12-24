import { type ComponentType, lazy } from "react";
import {
  Campfire,
  ColorRainLines,
  DigitalClock3D,
  Fireworks,
  GravityParticles,
  LinesBeLining,
  ParticleAttraction,
  RainbowGrid,
  RainbowLinesOfStraightness,
  RainbowShinyComets,
  RainbowSimpleMotionParticles,
  RainbowTransfer,
  RainScreen,
  RandomWords,
  SlideClock,
  Starfield,
} from "./components";

// Three.js is most of the demo's weight; load it only when a 3D scene is opened.
const ChillLion = lazy(() =>
  import("./components/three/ChillLion").then((m) => ({ default: m.ChillLion })),
);
const RacingLines = lazy(() =>
  import("./components/three/RacingLines").then((m) => ({ default: m.RacingLines })),
);

export type PropValue = string | number | boolean | string[] | undefined;

export type PropControl =
  | { kind: "range"; min: number; max: number; step: number }
  | { kind: "boolean" }
  | { kind: "text" }
  | { kind: "select"; options: string[] };

export interface PropDoc {
  name: string;
  type: string;
  /** Shown in the table. */
  defaultLabel: string;
  /** Used by the live controls when the preview has no value yet. */
  defaultValue?: PropValue;
  description: string;
  control?: PropControl;
}

export type ShowcaseType = "Canvas" | "CSS" | "DOM" | "DOM + Canvas" | "SVG" | "Three.js";

export interface ShowcaseItem {
  slug: string;
  title: string;
  original: string;
  exportName: string;
  type: ShowcaseType;
  description: string;
  hint?: string;
  // biome-ignore lint/suspicious/noExplicitAny: one generic preview renders every component
  Component: ComponentType<any>;
  /** Component-specific props (the shared ones come from the type). */
  props: PropDoc[];
  /** Values the preview starts with. */
  preview?: Record<string, PropValue>;
}

const range = (min: number, max: number, step: number): PropControl => ({
  kind: "range",
  min,
  max,
  step,
});
const bool: PropControl = { kind: "boolean" };

export const sizePropDocs: PropDoc[] = [
  {
    name: "height",
    type: "number | string",
    defaultLabel: "bileşene göre",
    description: 'Kutunun yüksekliği. Sayı piksel, string her CSS değeri ("50vh", "clamp(...)").',
  },
  {
    name: "aspectRatio",
    type: "number | string",
    defaultLabel: "—",
    description:
      'Sabit yükseklik yerine en-boy oranı: 16 / 9 veya "4 / 3". Verilince height yok sayılır.',
  },
  {
    name: "fill",
    type: "boolean",
    defaultLabel: "false",
    description:
      "Ebeveynin yüksekliğini doldurur (arka plan, hero). Ebeveynin bir yüksekliği olmalı.",
  },
  {
    name: "minHeight",
    type: "number | string",
    defaultLabel: "160px",
    description: "Kutunun inebileceği en küçük yükseklik. fill modunda varsayılan 0.",
  },
];

export const basePropDocs: PropDoc[] = [
  {
    name: "className / style",
    type: "string / CSSProperties",
    defaultLabel: "—",
    description:
      "Kök elemana ek class ve inline stil. Kütüphane stilleri .mxac-root altında kalır.",
  },
  {
    name: "decorative",
    type: "boolean",
    defaultLabel: "false",
    description: "Süs amaçlı kullanımda ekran okuyuculardan gizler (aria-hidden).",
  },
  {
    name: "respectReducedMotion",
    type: "boolean",
    defaultLabel: "true",
    description: 'İşletim sisteminde "hareketi azalt" açıksa sabit bir kare gösterir.',
  },
  {
    name: "ref, id, aria-*, data-*, on*",
    type: "HTML div props",
    defaultLabel: "—",
    description: "Bilinmeyen her prop kök <div>'e geçer; ref de oraya bağlanır.",
  },
];

export const pausedDoc: PropDoc = {
  name: "paused",
  type: "boolean",
  defaultLabel: "false",
  defaultValue: false,
  description: "Animasyonu o karede dondurur. Ekran dışındayken zaten kendiliğinden durur.",
  control: bool,
};

export const motionPropDocs: PropDoc[] = [
  {
    name: "speed",
    type: "number",
    defaultLabel: "1",
    defaultValue: 1,
    description:
      "Hız çarpanı (0 dondurur). Değiştirmek animasyonu sıfırlamaz; 120 Hz ekranda da aynı hızda oynar.",
    control: range(0, 4, 0.05),
  },
  {
    name: "quality",
    type: '"auto" | "low" | "medium" | "high"',
    defaultLabel: '"auto"',
    defaultValue: "auto",
    description:
      "Parçacık ve piksel yoğunluğu bütçesi. auto, telefonda ve tam ekran 4K yüzeylerde otomatik düşürür.",
    control: { kind: "select", options: ["auto", "low", "medium", "high"] },
  },
  pausedDoc,
];

const interactiveDoc = (description: string): PropDoc => ({
  name: "interactive",
  type: "boolean",
  defaultLabel: "true",
  defaultValue: true,
  description,
  control: bool,
});

const clockDocs: PropDoc[] = [
  {
    name: "value",
    type: "Date | string | number",
    defaultLabel: "şimdi",
    description:
      "Sabit bir saat gösterir. Verilmezse canlı akar; tüm saatler tek bir zamanlayıcıyı paylaşır.",
  },
  {
    name: "use24HourClock",
    type: "boolean",
    defaultLabel: "true",
    defaultValue: true,
    description: "24 saat / 12 saat biçimi.",
    control: bool,
  },
  {
    name: "showSeconds",
    type: "boolean",
    defaultLabel: "true",
    defaultValue: true,
    description: "Saniye hanelerini gösterir.",
    control: bool,
  },
  {
    name: "timeZone",
    type: "string",
    defaultLabel: "ziyaretçinin bölgesi",
    defaultValue: "",
    description: 'IANA saat dilimi, ör. "Europe/Istanbul" veya "America/New_York".',
    control: { kind: "text" },
  },
];

/** Which shared groups a type of component accepts. */
export function sharedDocsFor(item: ShowcaseItem): PropDoc[] {
  if (item.type === "Canvas" || item.type === "Three.js") return motionPropDocs;
  if (item.slug === "slide-clock") return [];
  if (item.slug === "campfire") return [motionPropDocs[0]!, pausedDoc];
  return [pausedDoc];
}

export const showcaseItems: ShowcaseItem[] = [
  {
    slug: "fireworks",
    title: "Fireworks",
    original: "Havai Fişek",
    exportName: "Fireworks",
    type: "Canvas",
    description:
      "Otomatik veya tıklamayla patlayan havai fişek. Parçacık sayısı, hız ve patlama boyutu canlı değişir.",
    hint: "Önizlemeye tıklayarak yeni bir patlama başlat.",
    Component: Fireworks,
    props: [
      {
        name: "particles",
        type: "number",
        defaultLabel: "100",
        defaultValue: 100,
        description: "Aynı anda sahnedeki parçacık tavanı.",
        control: range(10, 400, 10),
      },
      {
        name: "autoLaunch",
        type: "boolean",
        defaultLabel: "true",
        defaultValue: true,
        description: "Tıklamadan da patlama başlatır.",
        control: bool,
      },
      {
        name: "burstSize",
        type: "number",
        defaultLabel: "1",
        defaultValue: 1,
        description: "Her tıklamada çıkan parçacık sayısı (1–20).",
        control: range(1, 20, 1),
      },
      interactiveDoc("Tıklama / dokunmayla patlama açar."),
    ],
    preview: { particles: 130, burstSize: 3, speed: 1.08 },
  },
  {
    slug: "campfire",
    title: "Campfire",
    original: "Kamp Ateşi",
    exportName: "Campfire",
    type: "CSS",
    description:
      "Saf CSS ile çizilmiş kamp ateşi. Canvas yok, bu yüzden sunucuda da render edilir.",
    Component: Campfire,
    props: [
      {
        name: "intensity",
        type: "number",
        defaultLabel: "1",
        defaultValue: 1,
        description: "Alev boyutu ve canlılığı (0.45–1.8).",
        control: range(0.45, 1.8, 0.05),
      },
      {
        name: "sparks",
        type: "boolean",
        defaultLabel: "true",
        defaultValue: true,
        description: "Uçuşan kıvılcımları gösterir.",
        control: bool,
      },
      {
        name: "logs",
        type: "boolean",
        defaultLabel: "true",
        defaultValue: true,
        description: "Odun yığınını gösterir.",
        control: bool,
      },
    ],
    preview: { intensity: 1.08 },
  },
  {
    slug: "slide-clock",
    title: "Slide Clock",
    original: "Kapsamlı Döner Saat",
    exportName: "SlideClock",
    type: "DOM",
    description:
      "Rakam sütunlarının kayarak yerine oturduğu saat. Saat dilimi ve sabit değer alabilir.",
    Component: SlideClock,
    props: clockDocs,
  },
  {
    slug: "digital-clock-3d",
    title: "3D Digital Clock",
    original: "3D Dijital Saat",
    exportName: "DigitalClock3D",
    type: "DOM + Canvas",
    description:
      "İmlece doğru eğilen 3D yedi segmentli saat. Eğilme React state'i değil CSS değişkeni kullanır, fare hareketi yeniden render etmez.",
    hint: "Saatin üzerinde gezinerek perspektifi değiştir.",
    Component: DigitalClock3D,
    props: [
      ...clockDocs,
      interactiveDoc("İmleçle 3D eğilmeyi açar."),
      {
        name: "showNetwork",
        type: "boolean",
        defaultLabel: "true",
        defaultValue: true,
        description: "Arkadaki ağ animasyonunu gösterir.",
        control: bool,
      },
    ],
  },
  {
    slug: "lines-be-lining",
    title: "Lines Be Lining",
    original: "LinesBeLining",
    exportName: "LinesBeLining",
    type: "Canvas",
    description: "Soldan sağa akan renkli yatay çizgiler.",
    Component: LinesBeLining,
    props: [
      {
        name: "density",
        type: "number",
        defaultLabel: "1",
        defaultValue: 1,
        description: "Çizgi doğma sıklığı çarpanı (0.2–3). Temel sıklık kutu yüksekliğini izler.",
        control: range(0.2, 3, 0.1),
      },
    ],
  },
  {
    slug: "particle-attraction",
    title: "Particle Attraction",
    original: "ParticleAttraction",
    exportName: "ParticleAttraction",
    type: "Canvas",
    description: "İmlece doğru çekilen renkli parçacıklar.",
    hint: "İmleci gezdirerek çekim noktasını taşı.",
    Component: ParticleAttraction,
    props: [
      {
        name: "particles",
        type: "number",
        defaultLabel: "220",
        defaultValue: 220,
        description: "Parçacık sayısı.",
        control: range(20, 800, 10),
      },
      interactiveDoc("Çekim noktası imleci izler."),
    ],
  },
  {
    slug: "racing-lines",
    title: "Racing Lines",
    original: "RacingLines",
    exportName: "RacingLines",
    type: "Three.js",
    description:
      "Three.js ile üretilmiş 3D kutu tüneli. Satır ve sütun değişince sahne yeniden kurulur.",
    hint: "Sürükleyerek bakış açısını kaydır; basılı tutunca hızlanır.",
    Component: RacingLines,
    props: [
      {
        name: "rows",
        type: "number",
        defaultLabel: "14",
        defaultValue: 14,
        description: "Tünel derinliğindeki satır sayısı (2–40).",
        control: range(2, 40, 1),
      },
      {
        name: "cols",
        type: "number",
        defaultLabel: "16",
        defaultValue: 16,
        description: "Yan yana sütun sayısı (2–40).",
        control: range(2, 40, 1),
      },
      interactiveDoc("Sürükleme ve basılı tutma ile kontrol."),
    ],
  },
  {
    slug: "rainbow-straightness",
    title: "Rainbow Straightness",
    original: "RainbowLinesOfStraightness",
    exportName: "RainbowLinesOfStraightness",
    type: "Canvas",
    description: "Merkezden düz ve çapraz açılarla dallanan gökkuşağı çizgileri.",
    Component: RainbowLinesOfStraightness,
    props: [
      {
        name: "maxLines",
        type: "number",
        defaultLabel: "110",
        defaultValue: 110,
        description: "Aynı anda yaşayan en fazla dal.",
        control: range(10, 400, 10),
      },
    ],
  },
  {
    slug: "shiny-comets",
    title: "Shiny Comets",
    original: "RainbowShinyComets",
    exportName: "RainbowShinyComets",
    type: "Canvas",
    description: "Parlayarak düşen ve yere çarpınca sarsıntı yapan kuyruklu yıldızlar.",
    Component: RainbowShinyComets,
    props: [
      {
        name: "comets",
        type: "number",
        defaultLabel: "16",
        defaultValue: 16,
        description: "Gökyüzündeki kuyruklu yıldız sayısı.",
        control: range(3, 60, 1),
      },
    ],
  },
  {
    slug: "simple-motion",
    title: "Simple Motion",
    original: "RainbowSimpleMotionParticles",
    exportName: "RainbowSimpleMotionParticles",
    type: "Canvas",
    description: "Sekiz çizerek birbirini kovalayan gökkuşağı noktaları. İşlemciyi çok az yorar.",
    Component: RainbowSimpleMotionParticles,
    props: [
      {
        name: "particles",
        type: "number",
        defaultLabel: "120",
        defaultValue: 120,
        description: "Yoldaki nokta sayısı.",
        control: range(10, 600, 10),
      },
      {
        name: "dotSize",
        type: "number",
        defaultLabel: "2",
        defaultValue: 2,
        description: "Nokta yarıçapı (px).",
        control: range(0.5, 10, 0.5),
      },
    ],
  },
  {
    slug: "rainbow-transfer",
    title: "Rainbow Transfer",
    original: "RainbowTransfer",
    exportName: "RainbowTransfer",
    type: "Canvas",
    description:
      "İki bulut arasında akan gökkuşağı yayları. Panel kısa kenara sığar, dikey kutuda da bütün kalır.",
    Component: RainbowTransfer,
    props: [],
  },
  {
    slug: "rainbow-grid",
    title: "Rainbow Grid",
    original: "SidenumChoserRainbowGrid",
    exportName: "RainbowGrid",
    type: "Canvas",
    description: "Dönen altıgen ızgarada dolaşan elektrikli gökkuşağı çizgileri.",
    Component: RainbowGrid,
    props: [
      {
        name: "lines",
        type: "number",
        defaultLabel: "44",
        defaultValue: 44,
        description: "Izgaradaki çizgi sayısı.",
        control: range(6, 200, 2),
      },
    ],
  },
  {
    slug: "random-words",
    title: "Random Words",
    original: "RandomWords",
    exportName: "RandomWords",
    type: "SVG",
    description:
      "Kelimelerin sırayla patlayarak belirdiği SVG animasyonu. Kendi listenizi verebilirsiniz.",
    Component: RandomWords,
    props: [
      {
        name: "words",
        type: "string[]",
        defaultLabel: "dahili liste",
        description: "Sırayla gösterilecek kelimeler.",
      },
      {
        name: "duration",
        type: "number",
        defaultLabel: "2000",
        defaultValue: 2000,
        description: "Her kelimenin süresi (ms).",
        control: range(250, 6000, 50),
      },
      {
        name: "suffix",
        type: "string",
        defaultLabel: '"!"',
        defaultValue: "!",
        description: "Kelimenin sonuna eklenen metin.",
        control: { kind: "text" },
      },
      {
        name: "hue",
        type: "number",
        defaultLabel: "350",
        defaultValue: 350,
        description: "İlk kelimenin arka plan tonu (0–360).",
        control: range(0, 360, 1),
      },
      {
        name: "onWordChange",
        type: "(word: string) => void",
        defaultLabel: "—",
        description: "Kelime her değiştiğinde çağrılır.",
      },
    ],
    preview: { words: ["awesome", "react", "motion", "library", "spark"], duration: 1800 },
  },
  {
    slug: "color-rain-lines",
    title: "Color Rain Lines",
    original: "Renkli Akan Çizgiler",
    exportName: "ColorRainLines",
    type: "Canvas",
    description: "Yağmur gibi yukarıdan aşağıya akan renkli çizgiler.",
    Component: ColorRainLines,
    props: [
      {
        name: "density",
        type: "number",
        defaultLabel: "1",
        defaultValue: 1,
        description: "Çizgi sayısı çarpanı (0.2–3). Değişince sahne yeniden kurulur.",
        control: range(0.2, 3, 0.1),
      },
    ],
  },
  {
    slug: "starfield",
    title: "Starfield",
    original: "Starfield",
    exportName: "Starfield",
    type: "Canvas",
    description: "Yavaşça yörüngede dönen yıldız alanı.",
    Component: Starfield,
    props: [
      {
        name: "density",
        type: "number",
        defaultLabel: "1",
        defaultValue: 1,
        description: "Yıldız sayısı çarpanı (0.2–3). Değişince sahne yeniden kurulur.",
        control: range(0.2, 3, 0.1),
      },
    ],
  },
  {
    slug: "rain-screen",
    title: "Rain Screen",
    original: "Yağmur Ekranı",
    exportName: "RainScreen",
    type: "Canvas",
    description:
      "Cam yüzeyinde yağmur: boncuklar, kırılmalı akan damlalar ve isteğe bağlı şehir silüeti.",
    hint: "İmleci hareket ettirerek yakındaki damlaları it.",
    Component: RainScreen,
    props: [
      {
        name: "density",
        type: "number",
        defaultLabel: "1",
        defaultValue: 1,
        description: "Damla, iz ve boncuk miktarı (0.2–2.4). Değişince sahne yeniden kurulur.",
        control: range(0.2, 2.4, 0.05),
      },
      {
        name: "showCity",
        type: "boolean",
        defaultLabel: "true",
        defaultValue: true,
        description: "Şehir silüetini gösterir. Anında açılıp kapanır.",
        control: bool,
      },
      interactiveDoc("İmleç yakındaki damlaları iter."),
    ],
    preview: { density: 1.08, speed: 0.9 },
  },
  {
    slug: "gravity-particles",
    title: "Gravity Particles",
    original: "Yerçekimli Parçacıklar",
    exportName: "GravityParticles",
    type: "Canvas",
    description: "Gezen çekim kuyularının savurduğu parçacıklar. İmleç kaynağı taşır.",
    hint: "İmleci gezdirerek kaynak noktasını değiştir.",
    Component: GravityParticles,
    props: [
      {
        name: "particles",
        type: "number",
        defaultLabel: "220",
        defaultValue: 220,
        description: "Parçacık sayısı.",
        control: range(20, 800, 10),
      },
      {
        name: "orbits",
        type: "number",
        defaultLabel: "7",
        defaultValue: 7,
        description: "Çekim kuyusu sayısı (1–20). Değişince sahne yeniden kurulur.",
        control: range(1, 20, 1),
      },
      interactiveDoc("Kaynak noktası imleci izler."),
    ],
  },
  {
    slug: "chill-lion",
    title: "Chill Lion",
    original: "ChillTheLion",
    exportName: "ChillLion",
    type: "Three.js",
    description:
      "Three.js ile modellenmiş aslan ve vantilatör. Dar (telefon) kutularda kamera geri çekilir, sahne kırpılmaz.",
    hint: "İmleci gezdir; basılı tutarak vantilatörü çalıştır.",
    Component: ChillLion,
    props: [
      {
        name: "showInstructions",
        type: "boolean",
        defaultLabel: "true",
        defaultValue: true,
        description: "Aslanın altındaki ipucunu gösterir.",
        control: bool,
      },
      {
        name: "instructions",
        type: "{ title: string; subtitle?: string }",
        defaultLabel: "İngilizce metin",
        description: "İpucu metnini değiştirir (ör. Türkçe sayfa için).",
      },
      interactiveDoc("İmleç ve basılı tutma ile kontrol."),
    ],
  },
];

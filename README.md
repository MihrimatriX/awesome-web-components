# Awesome Components

Canvas, CSS ve Three.js ile yapılmış 18 animasyonlu React 19 bileşeni. Hepsi
responsive, TypeScript tipli, SSR (Next.js App Router) uyumlu ve CSS import
etmeden çalışır.

Canlı demo: https://mihrimatrix.github.io/awesome-web-components/

Demo sayfasında bir bileşen seçip prop'larını canlı değiştirebilir, telefon /
tablet genişliğinde ve farklı en-boy oranlarında deneyebilir, o ayarlarla
kullanım kodunu kopyalayabilirsin.

## Kurulum

```bash
npm install awesome-web-components react react-dom three
```

```tsx
import { RainScreen } from "awesome-web-components";

export function Hero() {
  return <RainScreen aspectRatio={16 / 9} density={1.15} speed={0.9} />;
}
```

React 19 veya üstü gerekir. `three` yalnızca `ChillLion` ve `RacingLines` için
gerekir ama peer dependency olarak kurulmalıdır. Bundler kullanmadığın bileşenleri ağaçtan atar; sadece
`Campfire` kullanan bir sayfanın paketine Three.js girmez.

Tarayıcı olarak container query birimlerini (`cqw` / `cqh`) destekleyen sürümler
gerekir: Chrome / Edge 105+, Safari 16+, Firefox 110+.

Paketi kullanmak istemezsen `src/components/` klasörünü projene kopyalayabilirsin.
Dosyalar `.tsx`; Vite, Next.js ve TypeScript destekleyen her bundler doğrudan
derler.

### Next.js (App Router)

Her bileşen dosyası `"use client"` ile başlar, bu yüzden Server Component içinden
doğrudan import edilebilir:

```tsx
// app/page.tsx (Server Component)
import { Campfire, SlideClock } from "awesome-web-components";

export default function Page() {
  return (
    <>
      <Campfire height={240} />
      <SlideClock height={200} timeZone="Europe/Istanbul" />
    </>
  );
}
```

Stiller React 19'un `<style precedence>` desteğiyle `<head>`'e bir kez eklenir,
sunucu render'ında da. Ayrı bir CSS import'u gerekmez, ilk kare stilsiz gelmez.

Saatler sunucuda ve hydration sırasında `00:00:00` çizer, gerçek saat hydration
biter bitmez gelir. Böylece "hydration mismatch" uyarısı çıkmaz.

## Boyutlandırma

Bileşenler her zaman ebeveynin genişliğine uyar, taşmaz. Yükseklik için üç mod
var:

| Mod             | Kullanım                                                 | Ne zaman                                          |
| --------------- | -------------------------------------------------------- | ------------------------------------------------- |
| Sabit yükseklik | `height={360}` veya `height="clamp(240px, 40vw, 480px)"` | Varsayılan. Sayı piksel, string her CSS değeri.   |
| En-boy oranı    | `aspectRatio={16 / 9}` veya `aspectRatio="4 / 3"`        | Kart, galeri, video benzeri alanlar.              |
| Ebeveyni doldur | `fill`                                                   | Arka plan, hero. Ebeveynin bir yüksekliği olmalı. |

`minHeight` varsayılan olarak `160px` (`fill` modunda `0`). İçerik (rakamlar,
yazılar, kamp ateşi, aslan sahnesi) hem genişliğe hem yüksekliğe göre ölçeklenir,
alçak ve geniş bir şeritte de, dikey bir telefon kutusunda da sığar. Büyük bir
kutuda içerik de büyür; saat ve kelimelerin üst boyut sınırı yoktur.

```tsx
<section style={{ position: "relative", height: "100svh" }}>
  <Starfield fill decorative />
</section>;
```

## Ortak prop'lar

Her bileşen bunları alır:

| Prop                                   | Tip                | Varsayılan    | Açıklama                                           |
| -------------------------------------- | ------------------ | ------------- | -------------------------------------------------- |
| `height`                               | `number \| string` | bileşene göre | Sabit yükseklik.                                   |
| `aspectRatio`                          | `number \| string` | —             | En-boy oranı; verilince `height` yok sayılır.      |
| `fill`                                 | `boolean`          | `false`       | Ebeveynin yüksekliğini doldurur.                   |
| `minHeight`                            | `number \| string` | `160px`       | En küçük yükseklik.                                |
| `paused`                               | `boolean`          | `false`       | O karede dondurur. Ekran dışındayken zaten durur.  |
| `respectReducedMotion`                 | `boolean`          | `true`        | OS'te "hareketi azalt" açıksa sabit kare gösterir. |
| `decorative`                           | `boolean`          | `false`       | Süs amaçlıysa ekran okuyuculardan gizler.          |
| `className`, `style`                   |                    | —             | Kök `<div>`'e gider.                               |
| `ref`, `id`, `aria-*`, `data-*`, `on*` |                    | —             | Bilinmeyen her prop kök `<div>`'e geçer.           |

Canvas ve Three.js bileşenleri ayrıca şunları alır:

| Prop          | Tip                                     | Varsayılan | Açıklama                                                                                        |
| ------------- | --------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| `speed`       | `number`                                | `1`        | Hız çarpanı (0–4, 0 dondurur). Değiştirmek animasyonu sıfırlamaz.                               |
| `quality`     | `"auto" \| "low" \| "medium" \| "high"` | `"auto"`   | Parçacık sayısı ve piksel yoğunluğu bütçesi. `auto` küçük kutularda (telefon) otomatik düşürür. |
| `interactive` | `boolean`                               | `true`     | İmleç / dokunma tepkisi (etkileşimli olanlarda).                                                |

Animasyonlar ekranın yenileme hızından bağımsız olarak saniyede 60 adım ilerler;
120 Hz bir ekranda iki kat hızlı oynamaz.

## Bileşenler

| Bileşen                        | Tür          | Kendi prop'ları                                                                    |
| ------------------------------ | ------------ | ---------------------------------------------------------------------------------- |
| `RainScreen`                   | Canvas       | `density`*, `showCity`, `interactive`                                              |
| `Fireworks`                    | Canvas       | `particles`, `autoLaunch`, `burstSize`, `interactive`                              |
| `GravityParticles`             | Canvas       | `particles`, `orbits`*, `interactive`                                              |
| `ParticleAttraction`           | Canvas       | `particles`, `interactive`                                                         |
| `ColorRainLines`               | Canvas       | `density`*                                                                         |
| `Starfield`                    | Canvas       | `density`*                                                                         |
| `LinesBeLining`                | Canvas       | `density`                                                                          |
| `RainbowGrid`                  | Canvas       | `lines`                                                                            |
| `RainbowLinesOfStraightness`   | Canvas       | `maxLines`                                                                         |
| `RainbowShinyComets`           | Canvas       | `comets`                                                                           |
| `RainbowSimpleMotionParticles` | Canvas       | `particles`, `dotSize`                                                             |
| `RainbowTransfer`              | Canvas       | —                                                                                  |
| `RacingLines`                  | Three.js     | `rows`_, `cols`_, `interactive`                                                    |
| `ChillLion`                    | Three.js     | `showInstructions`, `instructions`, `interactive`                                  |
| `Campfire`                     | CSS          | `intensity`, `sparks`, `logs`, `speed`                                             |
| `RandomWords`                  | SVG          | `words`, `duration`, `suffix`, `hue`, `onWordChange`                               |
| `SlideClock`                   | DOM          | `value`, `use24HourClock`, `showSeconds`, `timeZone`                               |
| `DigitalClock3D`               | DOM + Canvas | `value`, `use24HourClock`, `showSeconds`, `timeZone`, `interactive`, `showNetwork` |

`*` işaretli prop'lar sahneyi yeniden kurar (parçacıkları baştan yerleştirir).
Diğer bütün prop'lar canlıdır: değiştiğinde animasyon kaldığı yerden devam eder.

Her bileşenin prop tipi export edilir (`RainScreenProps`, `FireworksProps`, …);
editörde her prop'un açıklaması ve varsayılanı görünür.

```tsx
import { ChillLion, type ChillLionProps } from "awesome-web-components";

const turkish: ChillLionProps["instructions"] = {
  title: "Rüzgar için basılı tut",
  subtitle: "aslan bayılacak",
};

<ChillLion aspectRatio="4 / 3" instructions={turkish} />;
```

## Performans ve erişilebilirlik

- Sahne, kutu ekrana yaklaşınca kurulur; uzun bir sayfa kimsenin inmediği
  animasyonların (ve WebGL context'lerinin) bedelini ödemez.
- Ekrandan çıkan veya duraklatılan animasyon hiç kare istemez, geri gelince devam
  eder. CSS animasyonları da durur.
- Yavaş cihazda animasyon kare atlamak yerine yavaşlar; telafi adımları üst üste
  binip sayfayı kilitlemez.
- Kutu boyutu değişirken son kare oranı bozulmadan ölçeklenir, boyut oturunca sahne bir
  kez yeniden kurulur. Mobilde URL çubuğunun kayması sahneyi sıfırlamaz.
- `quality="auto"` küçük kutularda parçacık sayısını ve DPR'ı düşürür, tam ekran 4K /
  retina yüzeylerde toplam piksel sayısını sınırlar.
- İmleci izleyen bileşenlerde yatay sürükleme efekte gider, dikey kaydırma sayfada
  kalır; telefonda sayfa takılmaz.
- "Hareketi azalt" açıkken veya `paused` başlatıldığında boş kutu değil, tamamlanmış bir
  kare görünür.
- `DigitalClock3D` eğilmesini CSS değişkeniyle yapar; fare hareketi React render'ı
  tetiklemez. Sayfadaki bütün saatler tek bir zamanlayıcıyı paylaşır.
- WebGL yoksa Three.js bileşenleri hata fırlatmaz, arka plan rengini gösterir.
- Kök eleman `role="img"` ve açıklayıcı bir `aria-label` taşır; kendi
  `aria-label`'ını verebilir veya `decorative` ile gizleyebilirsin.

## 0.2'den geçiş

- React 19 gerekir. Bileşenler `forwardRef` yerine `ref`'i normal prop olarak alır;
  kullanım aynı: `<Starfield ref={ref} />`.
- `awesome-web-components/styles.css`, `componentStyles` ve
  `ensureComponentStyles` kaldırıldı; stiller SSR'da da otomatik gelir.
- Türkçe takma adlar (`HavaiFisek`, `YagmurEkrani`, …) kaldırıldı; İngilizce
  isimleri kullan.
- İç CSS sınıfları `aw-*` yerine `mxac-*`; eski `--aw-*` değişkenleri artık
  okunmuyor. Kendi CSS'in bunlara dokunuyorsa güncelle.

## Geliştirme

```bash
npm install
npm run dev        # demo: http://localhost:5173/
npm run lint       # Biome: lint + format kontrolü (düzeltmek için npm run format)
npm run typecheck  # strict TypeScript
npm test           # Vitest: SSR render ve yardımcı fonksiyon testleri
npm run build      # demo sitesi -> dist/
npm run build:lib  # npm paketi -> lib/ (ESM + CJS + .d.ts)
```

`main` dalına her push'ta demo sitesi GitHub Pages'e yüklenir
(`.github/workflows/pages.yml`).

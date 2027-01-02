# Awesome Components

Canvas, SVG, CSS ve Three.js ile yapılmış 180 animasyonlu React 19 bileşeni: arka
planlar, butonlar, kartlar, menüler, formlar, slider'lar, metin, imleç ve kaydırma
efektleri, yükleyiciler, çizimler, saatler, küçük oyunlar ve 3D sahneler. Hepsi
responsive, TypeScript tipli, SSR (Next.js App Router) uyumlu ve CSS import
etmeden çalışır.

Canlı demo: https://mihrimatrix.github.io/awesome-web-components/

Demo sitesi bir galeridir: kartın üstüne gelince bileşen oynar. Kategoriye göre
süzebilir ya da arayabilirsin (`/` tuşu). Bileşenin sayfasında prop'larını canlı
değiştirebilir, telefon / tablet genişliğinde ve farklı en-boy oranlarında deneyebilir,
o ayarlarla kullanım kodunu kopyalayabilirsin.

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
gerekir: Chrome / Edge 105+, Safari 16+, Firefox 110+. Kart, buton, form ve menü
gibi bileşenlerin çoğu `color-mix()`, `:has()` veya `@property` de kullanır; onlar
için Chrome / Edge 113+, Safari 17.2+, Firefox 128+ hedefle. `NumberSpinner`'ın dönen
rakamları CSS `mod()` ister (Chrome / Edge 125+).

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
sunucu render'ında da. Yeni bileşenlerin stili ayrıdır ve yalnızca o bileşen
kullanıldığında gelir. Ayrı bir CSS import'u gerekmez, ilk kare stilsiz gelmez.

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

### Kart

| Bileşen             | Tür          | Kendi prop'ları                                                                                                               |
| ------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `BorderGlowTiles`   | CSS          | `glow`, `heartColor`, `items`, `colors`, `onSelect`                                                                           |
| `CardStack3D`       | CSS          | `items`, `value`, `defaultValue`, `autoPlay`, `background`, `onValueChange`, `onSelect`                                       |
| `CutoutCard`        | SVG          | `title`, `text`, `badge`, `icon`, `accentColor`, `radius`, `backdrop`, `image`, `imageAlt`, `actionLabel`, `href`, `onAction` |
| `FlipCards`         | CSS          | `cards`, `backdrop`, `autoPlay`, `onSelect`                                                                                   |
| `GlassFanCards`     | CSS          | `items`, `angle`, `blur`, `background`, `open`, `defaultOpen`, `autoPlay`, `onOpenChange`, `onSelect`                         |
| `GlassNotices`      | CSS          | `items`, `onDismiss`, `onSelect`, `background`, `dismissLabel`, `emptyText`, `autoPlay`                                       |
| `GlassProfile3D`    | CSS          | `name`, `jobTitle`, `avatar`, `stats`, `actionLabel`, `actionActiveLabel`, `onAction`, `colors`, `tilt`, `thickness`          |
| `LiquidRippleCards` | DOM + Canvas | `cards`, `strength`, `calm`, `backdrop`, `autoPlay`, `onSelect`                                                               |
| `PlayingCardFan`    | CSS          | `cards`, `spread`, `background`, `shuffleButton`, `autoPlay`, `dealt`, `defaultDealt`, `onDealtChange`, `onShuffle`           |
| `PolaroidCards`     | CSS          | `cards`, `accent`, `backdrop`, `tilt`, `autoPlay`, `onSelect`                                                                 |
| `PopOutCards`       | CSS          | `cards`, `lean`, `background`, `autoPlay`, `onSelect`                                                                         |
| `RankList`          | CSS          | `items`, `unit`, `background`, `autoPlay`, `onSelect`                                                                         |
| `RoundOutCards`     | CSS          | `items`, `cardColor`, `textColor`, `background`, `autoPlay`, `onSelect`                                                       |
| `SciFiCards`        | SVG          | `cards`, `glow`, `grid`, `autoPlay`, `onSelect`                                                                               |
| `ServiceCards`      | CSS          | `accent`, `accentAlt`, `autoPlay`, `items`, `openIndex`, `defaultOpenIndex`, `onOpenIndexChange`, `onSelect`                  |
| `StackedPaperCards` | CSS          | `items`, `effect`, `sheets`, `background`, `autoPlay`, `onSelect`                                                             |
| `StampCards`        | SVG          | `items`, `edge`, `background`, `stripes`, `autoPlay`, `onSelect`                                                              |
| `TicketCard`        | SVG          | `items`, `paperColor`, `inkColor`, `background`, `autoPlay`, `value`, `defaultValue`, `onValueChange`                         |
| `TiltCards`         | DOM          | `cards`, `tilt`, `depth`, `backdrop`, `autoPlay`, `onSelect`                                                                  |

### Buton

| Bileşen              | Tür          | Kendi prop'ları                                                                                                                                      |
| -------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AquaButton`         | CSS          | `buttons`, `tint`, `caustics`, `squash`, `background`, `autoPlay`                                                                                    |
| `AuraButton`         | DOM + Canvas | `label`, `colors`, `buttonColor`, `textColor`, `background`, `sparks`, `href`, `onPress`, `autoPlay`                                                 |
| `BubbleButton`       | DOM + Canvas | `label`, `color`, `bubbleColors`, `textColor`, `background`, `count`, `href`, `onPress`, `autoPlay`                                                  |
| `DownloadButton`     | SVG          | `onDownload`, `progress`, `status`, `onStatusChange`, `labels`, `detail`, `duration`, `resetAfter`, `color`, `accentColor`, `background`, `autoPlay` |
| `DripButton`         | DOM + Canvas | `label`, `color`, `textColor`, `background`, `flow`, `pool`, `href`, `onPress`, `autoPlay`                                                           |
| `GlowGlassButtons`   | CSS          | `buttons`, `blur`, `shape`, `background`, `autoPlay`                                                                                                 |
| `GradientEdgeButton` | CSS          | `label`, `from`, `to`, `radius`, `href`, `onPress`, `disabled`, `background`, `autoPlay`                                                             |
| `MagneticButtons`    | DOM          | `items`, `strength`, `reach`, `color`, `textColor`, `background`, `autoPlay`, `onSelect`                                                             |
| `PixelButton`        | DOM + Canvas | `items`, `rows`, `buttonColor`, `textColor`, `background`, `autoPlay`, `onSelect`                                                                    |
| `RippleButton`       | DOM          | `items`, `duration`, `textColor`, `background`, `autoPlay`, `onSelect`                                                                               |
| `SkewArrowButtons`   | CSS          | `value`, `defaultValue`, `onValueChange`, `onIncrement`, `onDecrement`, `min`, `max`, `step`, `label`, `upColor`, `downColor`                        |
| `SlicedButton`       | CSS          | `items`, `slices`, `duration`, `stagger`, `background`, `autoPlay`, `onSelect`                                                                       |
| `SmokeButton`        | DOM + Canvas | `label`, `smokeColor`, `glowColor`, `density`, `background`, `href`, `onPress`, `autoPlay`                                                           |
| `SnakeBorderButton`  | SVG          | `buttons`, `snakeLength`, `radius`, `background`, `autoPlay`                                                                                         |
| `StripeFillButton`   | DOM + Canvas | `label`, `color`, `accent`, `lines`, `radius`, `background`, `curtain`, `href`, `onPress`, `autoPlay`                                                |
| `TextRollButton`     | CSS          | `items`, `roll`, `origin`, `duration`, `stagger`, `color`, `background`, `autoPlay`, `onSelect`                                                      |

### Menü

| Bileşen           | Tür | Kendi prop'ları                                                                                                             |
| ----------------- | --- | --------------------------------------------------------------------------------------------------------------------------- |
| `DiamondMenu`     | CSS | `items`, `onSelect`, `colors`, `background`, `push`, `labels`, `autoPlay`                                                   |
| `FloatingMenu`    | CSS | `pills`, `value`, `defaultValue`, `onValueChange`, `onSelect`, `side`, `background`, `autoPlay`                             |
| `FocusMenu`       | DOM | `items`, `defaultActive`, `onActiveChange`, `onSelect`, `color`, `colors`, `light`, `background`, `autoPlay`                |
| `ImageMenu`       | DOM | `items`, `variant`, `defaultActive`, `onActiveChange`, `onSelect`, `color`, `accent`, `background`, `autoPlay`              |
| `IsometricLayers` | CSS | `variant`, `color`, `colorAlt`, `autoPlay`, `items`, `value`, `defaultValue`, `onValueChange`                               |
| `MagicNav`        | SVG | `items`, `value`, `defaultValue`, `onValueChange`, `barColor`, `background`, `headline`, `autoPlay`                         |
| `MenuToggle`      | CSS | `variant`, `open`, `defaultOpen`, `onOpenChange`, `links`, `onSelect`, `label`, `closeLabel`, `color`, `colors`, `autoPlay` |
| `NineDotsMenu`    | CSS | `items`, `onSelect`, `open`, `defaultOpen`, `onOpenChange`, `label`, `colors`, `background`, `autoPlay`                     |
| `RadialMenu`      | CSS | `items`, `onSelect`, `open`, `defaultOpen`, `onOpenChange`, `label`, `colors`, `background`, `twist`, `autoPlay`            |
| `ScrollSpyNav`    | DOM | `sections`, `logo`, `navColor`, `autoPlay`, `onActiveChange`                                                                |
| `ShareFlower`     | CSS | `items`, `onSelect`, `open`, `defaultOpen`, `onOpenChange`, `label`, `colors`, `background`, `autoPlay`                     |
| `SidebarTabs`     | CSS | `items`, `value`, `defaultValue`, `onValueChange`, `color`, `surface`, `textColor`, `background`, `side`, `autoPlay`        |
| `SpotlightTabs`   | CSS | `items`, `value`, `defaultValue`, `onValueChange`, `color`, `background`, `labels`, `autoPlay`                              |

### Form

| Bileşen            | Tür | Kendi prop'ları                                                                                                                                                               |
| ------------------ | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Calculator`       | CSS | `onResult`, `color`, `bodyColor`, `background`, `decimal`, `autoPlay`, `labels`                                                                                               |
| `CheckoutForm`     | CSS | `onSubmit`, `labels`, `from`, `to`, `networkColors`, `background`, `autoPlay`                                                                                                 |
| `CoffeeToggle`     | CSS | `checked`, `defaultChecked`, `onCheckedChange`, `label`, `onLabel`, `offLabel`, `onColor`, `offColor`, `cupColor`, `textColor`, `background`, `name`, `disabled`, `autoPlay`  |
| `ColorPicker`      | DOM | `value`, `defaultValue`, `onValueChange`, `hue`, `swatches`, `theme`, `autoPlay`, `labels`                                                                                    |
| `GlowKeypad`       | CSS | `items`, `value`, `defaultValue`, `onChange`, `color`, `labels`, `background`, `autoPlay`                                                                                     |
| `LoginForm`        | CSS | `onSubmit`, `mode`, `defaultMode`, `onModeChange`, `registration`, `minPassword`, `color`, `logo`, `autoPlay`, `labels`                                                       |
| `NumberSpinner`    | DOM | `items`, `value`, `defaultValue`, `onValueChange`, `min`, `max`, `step`, `disabled`                                                                                           |
| `PasswordStrength` | CSS | `name`, `minLength`, `required`, `labels`, `colors`, `background`, `autoPlay`, `onStrengthChange`                                                                             |
| `RealisticSwitch`  | CSS | `items`, `value`, `defaultValue`, `onValueChange`, `color`, `offColor`, `background`, `autoPlay`                                                                              |
| `SmileyToggle`     | CSS | `checked`, `defaultChecked`, `onCheckedChange`, `label`, `onLabel`, `offLabel`, `onColor`, `offColor`, `faceColor`, `textColor`, `background`, `name`, `disabled`, `autoPlay` |
| `StickyNotes`      | DOM | `notes`, `defaultNotes`, `onNotesChange`, `colors`, `board`, `maxLength`, `autoPlay`, `labels`                                                                                |
| `TodoList`         | CSS | `title`, `items`, `defaultItems`, `onItemsChange`, `color`, `background`, `maxLength`, `labels`                                                                               |
| `TransformChecks`  | SVG | `question`, `note`, `choices`, `multiple`, `value`, `defaultValue`, `onValueChange`, `name`, `background`, `color`, `markColors`, `autoPlay`                                  |
| `WaveInput`        | DOM | `heading`, `fields`, `value`, `defaultValue`, `onValueChange`, `colors`, `errorColor`, `color`, `background`, `autoPlay`                                                      |

### Metin

| Bileşen              | Tür          | Kendi prop'ları                                                                                                                     |
| -------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `RandomWords`        | SVG          | `words`, `duration`, `suffix`, `hue`, `onWordChange`                                                                                |
| `CircleText`         | DOM          | `items`, `background`, `spread`, `interactive`, `onSelect`                                                                          |
| `FocusText`          | DOM          | `text`, `color`, `accent`, `background`, `lights`, `size`, `zoom`, `blur`                                                           |
| `GhostText`          | DOM          | `text`, `color`, `background`, `reach`, `drift`                                                                                     |
| `GoldDustText`       | Canvas       | `words`\*, `color`, `background`, `hold`, `dust`\*, `interactive`                                                                   |
| `GooText`            | SVG          | `text`, `color`, `colors`, `background`, `size`, `swell`, `drips`                                                                   |
| `GradientStrokeText` | CSS          | `text`, `colors`, `background`, `strokeWidth`, `autoPlay`, `defaultFilled`, `filled`, `onFilledChange`                              |
| `LayeredText3D`      | CSS          | `text`, `color`, `depthColor`, `background`, `layers`, `depth`, `ripple`                                                            |
| `LightShadowText`    | DOM + Canvas | `text`, `textColor`, `wallColor`, `lightColor`, `depth`, `softness`, `defaultPosition`, `position`, `onPositionChange`, `lampLabel` |
| `NeonBladeText`      | SVG          | `text`, `color`, `bladeColor`, `background`, `reflection`, `interactive`                                                            |
| `ParallaxText`       | DOM          | `text`, `fillColor`, `outlineColor`, `leftBackground`, `rightBackground`, `angle`, `strength`                                       |
| `RibbonText`         | Canvas       | `lines`, `colors`, `textColor`, `background`, `wind`                                                                                |
| `ScrambleText`       | DOM          | `text`, `texts`, `color`, `accent`, `background`, `glyphs`, `hold`                                                                  |
| `SpotlightText`      | DOM          | `text`, `revealText`, `color`, `inkColor`, `background`, `size`, `smoothing`                                                        |
| `WaterText`          | Canvas       | `text`, `level`, `waves`, `color`, `background`, `bubbles`, `interactive`                                                           |

### Slider

| Bileşen        | Tür | Kendi prop'ları                                                                                    |
| -------------- | --- | -------------------------------------------------------------------------------------------------- |
| `Carousel3D`   | DOM | `items`, `index`, `defaultIndex`, `onIndexChange`, `autoPlay`, `tilt`, `reflection`                |
| `CircleSlider` | CSS | `items`, `interval`, `startIndex`, `accentColor`, `pauseOnHover`                                   |
| `ImageSlider`  | DOM | `items`, `index`, `defaultIndex`, `onIndexChange`, `autoPlay`, `interval`, `accentColor`           |
| `MarqueeRows`  | CSS | `rows`, `background`, `inkColor`, `accentColor`, `fade`, `monochrome`, `autoHighlight`, `onSelect` |
| `PrismGallery` | DOM | `items`, `index`, `defaultIndex`, `onIndexChange`, `autoPlay`, `pitch`, `reflection`, `frameColor` |
| `SplitSlider`  | CSS | `items`, `index`, `defaultIndex`, `onIndexChange`, `autoPlay`, `interval`, `stack`                 |

### Görsel

| Bileşen            | Tür    | Kendi prop'ları                                                                                                                                   |
| ------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DirectionTiles`   | DOM    | `images`, `lean`, `backdrop`, `autoPlay`, `onSelect`                                                                                              |
| `ExpandingGallery` | CSS    | `images`, `value`, `defaultValue`, `onValueChange`, `accent`, `backdrop`, `autoPlay`, `onSelect`                                                  |
| `ImageOrbit`       | DOM    | `items`, `defaultIndex`, `stretch`, `depth`, `background`, `inkColor`, `onSelect`                                                                 |
| `MagicLineImages`  | CSS    | `images`, `lineColor`, `ink`, `paper`, `hatch`, `duration`, `autoPlay`, `onSelect`                                                                |
| `PhotoCube`        | CSS    | `images`, `boxColor`, `depth`, `backdrop`, `autoPlay`, `onSelect`                                                                                 |
| `PixelImage`       | Canvas | `images`, `pixelSize`\*, `pushRadius`, `interval`, `fit`, `background`, `interactive`, `index`, `defaultIndex`, `onIndexChange`                   |
| `ScratchReveal`    | Canvas | `image`, `children`, `foilColor`, `foilText`, `brush`, `threshold`, `backdrop`, `autoPlay`, `revealLabel`, `resetLabel`, `onReveal`, `onProgress` |
| `SketchImage`      | Canvas | `images`, `strokes`\*, `strokeWidth`\*, `curl`\*, `interval`, `fit`, `background`, `interactive`, `index`, `defaultIndex`, `onIndexChange`        |

### Kaydırma

| Bileşen              | Tür          | Kendi prop'ları                                                                                                     |
| -------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------- |
| `ParallaxScene`      | DOM          | `title`, `tagline`, `heading`, `text`, `depth`, `dusk`, `progress`, `onProgressChange`, `autoPlay`                  |
| `ScrollCurve`        | SVG          | `sections`, `depth`, `bounce`, `progress`, `onProgressChange`, `autoPlay`                                           |
| `ScrollFlyover`      | DOM          | `legs`, `accentColor`, `banking`, `clouds`, `progress`, `onProgressChange`, `autoPlay`                              |
| `ScrollMaskText`     | SVG          | `text`, `image`, `caption`, `pageColor`, `textColor`, `growth`, `progress`, `onProgressChange`, `autoPlay`          |
| `ScrollProgressRing` | DOM          | `children`, `variant`, `color`, `pageColor`, `progress`, `onProgressChange`, `autoPlay`                             |
| `ScrollShatterImage` | DOM + Canvas | `images`, `headline`, `columns`, `scatter`, `accentColor`, `background`, `progress`, `onProgressChange`, `autoPlay` |
| `ScrollSlider`       | DOM          | `items`, `index`, `defaultIndex`, `onIndexChange`, `accentColor`, `autoPlay`                                        |
| `ScrollYears`        | DOM          | `items`, `index`, `defaultIndex`, `onChange`, `color`, `outlineColor`, `backgroundColor`, `autoPlay`                |

### İmleç

| Bileşen              | Tür          | Kendi prop'ları                                                                                              |
| -------------------- | ------------ | ------------------------------------------------------------------------------------------------------------ |
| `ParticleAttraction` | Canvas       | `particles`, `interactive`                                                                                   |
| `GravityParticles`   | Canvas       | `particles`, `orbits`\*, `interactive`                                                                       |
| `ClickSpark`         | DOM + Canvas | `variant`, `colors`, `size`, `amount`, `autoPlay`, `background`, `children`                                  |
| `FlashlightGrid`     | Canvas       | `color`, `hueShift`, `tileSize`\*, `reach`, `lampLife`, `background`\*, `interactive`                        |
| `FollowingEyes`      | Canvas       | `count`\*, `colors`\*, `background`\*, `sleepAfter`, `track`, `autoPlay`, `interactive`                      |
| `InkCursor`          | Canvas       | `color`, `stainColor`, `size`, `tail`, `dryTime`, `background`, `interactive`                                |
| `LetterGlow`         | Canvas       | `message`\*, `color`\*, `messageColor`\*, `size`\*, `reach`, `hold`, `background`, `interactive`, `onReveal` |
| `MagicDots`          | Canvas       | `colors`, `dots`, `size`, `dotSize`, `stretch`, `background`, `interactive`                                  |
| `RibbonTrail`        | Canvas       | `colors`, `cellSize`\*, `thickness`, `stagger`, `glow`, `background`, `interactive`                          |
| `SiblingWave`        | DOM          | `bars`, `colors`, `spread`, `barColor`, `background`, `interactive`, `onActiveChange`                        |
| `SmokeCursor`        | Canvas       | `color`, `shadeColor`, `emberColor`, `density`, `size`, `rise`, `swirl`, `background`, `interactive`         |
| `StarTrail`          | Canvas       | `shape`, `color`, `size`, `amount`, `gravity`, `background`, `interactive`                                   |
| `TextTrail`          | DOM          | `text`, `colors`, `fontSize`, `elasticity`, `keepReadable`, `background`, `interactive`                      |

### Arka plan

| Bileşen                      | Tür    | Kendi prop'ları                                                                      |
| ---------------------------- | ------ | ------------------------------------------------------------------------------------ |
| `Fireworks`                  | Canvas | `particles`, `autoLaunch`, `burstSize`, `interactive`                                |
| `LinesBeLining`              | Canvas | `density`                                                                            |
| `RainbowLinesOfStraightness` | Canvas | `maxLines`                                                                           |
| `RainbowShinyComets`         | Canvas | `comets`                                                                             |
| `RainbowGrid`                | Canvas | `lines`                                                                              |
| `ColorRainLines`             | Canvas | `density`\*                                                                          |
| `Starfield`                  | Canvas | `density`\*                                                                          |
| `RainScreen`                 | Canvas | `density`\*, `showCity`, `interactive`                                               |
| `ArrowField`                 | Canvas | `background`, `color`, `nearColor`, `shape`, `gap`\*, `lag`, `marker`, `interactive` |
| `CubeField`                  | Canvas | `colors`, `cubeColor`, `cubeSize`\*, `reach`, `popRate`, `interactive`               |
| `FieldLines`                 | Canvas | `mode`, `color`, `accent`, `background`, `gap`\*, `radius`, `angle`\*, `interactive` |
| `GlowDotGrid`                | Canvas | `color`, `gap`\*, `pattern`, `interval`, `interactive`                               |
| `GridSwarm`                  | Canvas | `color`, `edgeColor`, `background`, `cellSize`\*, `radius`, `interactive`            |
| `HeartRain`                  | Canvas | `color`, `background`, `rate`, `bpm`, `buttonLabel`, `interactive`                   |
| `HoneycombGrid`              | Canvas | `cellSize`\*, `hue`, `hueRange`, `spread`, `background`, `interactive`               |
| `LetterRain`                 | Canvas | `text`, `color`, `background`, `density`, `size`, `interactive`                      |
| `LightningStorm`             | Canvas | `rain`, `wind`, `interval`, `color`, `interactive`, `onStrike`                       |
| `LiquidBlast`                | Canvas | `colors`, `background`, `blobs`\*, `power`, `autoBlast`, `interactive`               |
| `PlusPattern`                | Canvas | `colors`, `background`, `mark`, `gap`\*, `thickness`, `interval`, `interactive`      |
| `RisingLights`               | Canvas | `color`, `density`, `trail`, `sparks`                                                |
| `Snowfall`                   | Canvas | `density`, `wind`, `buildUp`, `lightColor`, `interactive`                            |
| `SoapBubbles`                | Canvas | `density`, `size`, `iridescence`, `background`, `interactive`, `onPop`               |
| `StaggerGrid`                | Canvas | `dots`\*, `colors`, `background`, `formations`\*, `interval`, `interactive`          |
| `StardustParticles`          | Canvas | `color`, `density`, `parallax`, `flares`, `interactive`                              |
| `SwirlBackground`            | Canvas | `colors`, `rays`, `twist`, `depth`, `tilt`, `interactive`                            |

### Döngü

| Bileşen                        | Tür    | Kendi prop'ları                                                                             |
| ------------------------------ | ------ | ------------------------------------------------------------------------------------------- |
| `RainbowSimpleMotionParticles` | Canvas | `particles`, `dotSize`                                                                      |
| `RainbowTransfer`              | Canvas | —                                                                                           |
| `DotSpiral`                    | Canvas | `variant`, `color`, `accentColor`, `arms`, `breath`, `background`                           |
| `DottedRings`                  | Canvas | `dots`, `jumpEvery`, `dotSize`, `color`, `secondColor`, `background`                        |
| `InfinityLoop`                 | CSS    | `colors`, `tail`, `thickness`, `track`, `background`                                        |
| `NeonArrows`                   | SVG    | `count`, `colors`, `thickness`, `glow`, `background`                                        |
| `SpectrumInfinity`             | Canvas | `bars`, `leap`, `pulses`, `colors`, `background`, `interactive`                             |
| `SquareVortex`                 | Canvas | `color`, `glowColor`, `rings`, `squares`, `twist`, `direction`, `background`, `interactive` |
| `WavyRings`                    | CSS    | `variant`, `rings`, `wave`, `colors`, `ball`, `background`                                  |

### Yükleyici

| Bileşen            | Tür    | Kendi prop'ları                                                                       |
| ------------------ | ------ | ------------------------------------------------------------------------------------- |
| `CounterPreloader` | DOM    | `progress`, `duration`, `loop`, `label`, `color`, `curtain`, `onComplete`, `children` |
| `HaloSpinner`      | CSS    | `colors`, `theme`, `spill`, `blocks`, `label`                                         |
| `LiquidLoader`     | Canvas | `colors`, `drops`, `stickiness`, `background`                                         |
| `NeonLoader`       | CSS    | `variant`, `color`, `accent`, `label`, `thickness`, `reflection`, `background`        |
| `PaperSpinner`     | Canvas | `leaves`, `shape`, `curl`, `color`, `background`                                      |
| `WavyLoadingText`  | CSS    | `text`, `color`, `glowColor`, `background`, `jump`                                    |

### Çizim

| Bileşen           | Tür          | Kendi prop'ları                                                                                       |
| ----------------- | ------------ | ----------------------------------------------------------------------------------------------------- |
| `Campfire`        | CSS          | `intensity`, `sparks`, `logs`                                                                         |
| `DayNightCity`    | Canvas       | `time`, `defaultTime`, `onTimeChange`, `dayLength`, `colors`, `traffic`, `interactive`                |
| `FaceScan`        | Canvas       | `color`, `accentColor`, `background`, `marks`, `scanningText`, `doneText`, `interactive`              |
| `FingerprintScan` | SVG          | `status`, `labels`, `color`, `accentColor`, `successColor`, `errorColor`, `background`                |
| `InfiniteStairs`  | CSS          | `bounce`, `ballColor`, `stairColor`, `skyColor`, `sunColor`, `wallColor`                              |
| `LightBulbs`      | DOM          | `count`, `value`, `defaultValue`, `onValueChange`, `onToggle`, `color`, `wall`, `stagger`, `autoPlay` |
| `LiquidBowl`      | Canvas       | `variant`, `vessels`, `level`, `bubbles`, `glow`, `background`, `interactive`                         |
| `QrScanner`       | SVG          | `seed`, `image`, `color`, `inkColor`, `background`, `caption`                                         |
| `TeaCup`          | DOM + Canvas | `steam`, `steamColor`, `teaColor`, `cupColor`, `accentColor`, `wallColor`, `interactive`              |
| `WalkingMan`      | SVG          | `time`, `dayLength`, `coatColor`, `accentColor`, `trouserColor`, `skinColor`                          |

### Saat ve sayaç

| Bileşen            | Tür          | Kendi prop'ları                                                                                             |
| ------------------ | ------------ | ----------------------------------------------------------------------------------------------------------- |
| `SlideClock`       | DOM          | `value`, `use24HourClock`, `showSeconds`, `timeZone`                                                        |
| `DigitalClock3D`   | DOM + Canvas | `value`, `use24HourClock`, `showSeconds`, `timeZone`, `interactive`, `showNetwork`                          |
| `AnalogClock`      | SVG          | `theme`, `accent`, `sweep`, `numerals`, `showSeconds`, `use24HourClock`, `timeZone`, `value`                |
| `CircularProgress` | CSS          | `items`, `thickness`, `tickCount`, `duration`, `unit`, `background`                                         |
| `CountdownTimer`   | DOM          | `target`, `duration`, `units`, `theme`, `heading`, `doneText`, `controls`, `colors`, `labels`, `onComplete` |
| `RingClock`        | SVG          | `value`, `use24HourClock`, `showSeconds`, `timeZone`, `hourColor`, `minuteColor`, `secondColor`, `labels`   |

### Oyun

| Bileşen          | Tür | Kendi prop'ları                                                                                                              |
| ---------------- | --- | ---------------------------------------------------------------------------------------------------------------------------- |
| `CatchMe`        | DOM | `text`, `stamina`, `reach`, `color`, `background`, `autoPlay`, `labels`, `onDodge`, `onCatch`                                |
| `DragDropSlots`  | DOM | `slots`, `items`, `value`, `defaultValue`, `onChange`, `swap`, `color`, `background`, `autoPlay`, `announce`, `instructions` |
| `FifteenPuzzle`  | DOM | `size`, `mix`, `seed`, `image`, `color`, `background`, `labels`, `onMove`, `onSolve`                                         |
| `MemoryGame`     | DOM | `pairs`, `color`, `background`, `seed`, `autoPlay`, `faces`, `labels`, `onMove`, `onWin`                                     |
| `SpinWheel`      | DOM | `items`, `duration`, `rimColor`, `background`, `autoPlay`, `labels`, `onSpin`, `onResult`                                    |
| `TicTacToe`      | DOM | `opponent`, `level`, `xColor`, `oColor`, `background`, `autoPlay`, `labels`, `onMove`, `onRoundEnd`                          |
| `TypingKeyboard` | DOM | `text`, `layout`, `accent`, `keyColor`, `background`, `autoPlay`, `labels`, `onComplete`                                     |

### 3D sahne

| Bileşen        | Tür          | Kendi prop'ları                                                                       |
| -------------- | ------------ | ------------------------------------------------------------------------------------- |
| `RacingLines`  | Three.js     | `rows`\*, `cols`\*, `interactive`                                                     |
| `ChillLion`    | Three.js     | `showInstructions`, `instructions`, `interactive`                                     |
| `AmbientCubes` | CSS          | `colors`, `glow`, `lift`, `tiles`, `background`                                       |
| `PixelCube`    | DOM + Canvas | `cells`, `litRatio`, `color`, `accentColor`, `cubeColor`, `background`, `interactive` |
| `Skyscrapers`  | Canvas       | `colors`, `background`, `towerSize`, `wave`, `interactive`                            |

`*` işaretli prop'lar sahneyi yeniden kurar (parçacıkları baştan yerleştirir).
Diğer bütün prop'lar canlıdır: değiştiğinde animasyon kaldığı yerden devam eder.

Canvas olmayan bileşenlerin sürekli oynayanları da `speed` alır (`Campfire`,
`InfinityLoop`, `WalkingMan`, `PaperSpinner` gibi); hangisinin aldığı demo sitesindeki
prop tablosunda ve bileşenin tipinde yazar.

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

### Kendi içeriğin ve olaylar

Kart, buton, menü, form ve slider'lar prop verilmeden de örnek içerikle çalışır.
Kendi içeriğini dizi olarak ver, seçimi callback ile al:

```tsx
import { useState } from "react";
import { ImageSlider, ServiceCards, SpotlightTabs } from "awesome-web-components";

export function Services() {
  const [tab, setTab] = useState("home");

  return (
    <>
      <SpotlightTabs
        value={tab}
        onValueChange={setTab}
        items={[
          { id: "home", label: "Ana sayfa", icon: "home" },
          { id: "music", label: "Müzik", icon: "music" },
        ]}
      />
      <ServiceCards
        items={[{ title: "Tasarım", text: "Net arayüzler.", icon: "palette" }]}
        onSelect={(item) => console.log(item.title)}
      />
      <ImageSlider items={[{ src: "/foto/kas.jpg", alt: "Kaş", title: "Kaş" }]} />
    </>
  );
}
```

- `value` / `index` / `openIndex` verirsen durumu sen yönetirsin; vermezsen bileşen
  kendisi tutar ve `defaultValue` / `defaultIndex` ile başlar.
- `icon` hazır bir ikon adıdır (`IconName` tipi); çoğu bileşen kendi React elemanını da alır.
- `autoPlay`, kimse dokunmadan efekti gösteren tanıtım turudur; ilk etkileşimde durur
  ya da ara verir. Gerçek bir sayfada istemiyorsan `autoPlay={false}` ver.
- `CheckoutForm` yalnızca arayüzdür: hiçbir şeyi saklamaz ve göndermez, değerleri
  `onSubmit`'e verir. Gerçek ödemede kart bilgisini kendi sunucundan geçirme, ödeme
  sağlayıcının güvenli alanlarını kullan.
- `LoginForm`, `FaceScan`, `FingerprintScan` ve `QrScanner` da yalnızca görseldir:
  kimlik doğrulamaz, kamera açmaz, kod okumaz. Sonucu kendi kodun belirler.
- `PasswordStrength` puanı tarayıcıda hesaplanan bir ipucudur, sunucudaki kontrolün
  yerini tutmaz.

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
- Kök eleman `role="img"` (içinde düğme, form veya bağlantı olanlarda `role="group"`)
  ve açıklayıcı bir `aria-label` taşır; kendi `aria-label`'ını verebilir veya
  `decorative` ile gizleyebilirsin. Gizlenen bir bileşenin düğmeleri odak da almaz.
- Düğme, sekme, kaydırıcı ve oyunlar klavyeyle de kullanılır.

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
npm test           # Vitest: SSR render, katalog ve yardımcı fonksiyon testleri
npm run build      # demo sitesi -> dist/
npm run build:lib  # npm paketi -> lib/ (ESM + CJS + .d.ts)
npm run posters    # galerideki eksik resimleri çeker -> public/posters/ (Chrome gerekir)
```

Yeni bileşen eklemek: dosyayı `src/components/<grup>/` altına koy,
`src/components/index.ts`'ten export et ve `src/showcase/items/` altına bir katalog
kaydı ekle; demo sitesi kaydı kendiliğinden bulur. Ardından `npm run posters` galeri
resmini çeker (görünüşü değişen bir bileşen için: `npm run posters -- flip-cards`).
Testler eksik kaydı ve eksik resmi yakalar.

`main` dalına her push'ta demo sitesi GitHub Pages'e yüklenir
(`.github/workflows/pages.yml`).

Sıradaki işler [yol haritasında](docs/yol-haritasi.md), eklenebilecek bileşenler
[bileşen fikirlerinde](docs/bilesen-fikirleri.md).

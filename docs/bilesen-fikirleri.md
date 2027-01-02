# Bileşen fikirleri

Kütüphanede 180 bileşen var; gösterişli efektlerde güçlü, her projede aranan günlük
parçalarda eksik. Bu belge eklenebilecek bileşenleri toplar. Site, paket ve test işleri
[yol haritasında](yol-haritasi.md).

- [Önce bunlar](#önce-bunlar): 12 bileşen, ayrıntılı tarifle
- [Yeni kategoriler](#yeni-kategoriler): Arayüz, Veri, Medya, Bölüm
- [Mevcut kategorilere eklenecekler](#mevcut-kategorilere-eklenecekler)
- [Hazır sayfa şablonları](#hazır-sayfa-şablonları)
- [Yeni bileşen kontrol listesi](#yeni-bileşen-kontrol-listesi)

**Tabloları okumak.** Prop'lar öneridir, yazarken değişebilir. Boy, işin büyüklüğüdür:

- **K**: tek dosya, çoğu CSS
- **O**: durum yönetimi, sürükleme ya da bir canvas sahnesi
- **B**: birkaç dosya; fizik, 3D ya da zor bir erişilebilirlik kalıbı

Yapılan bileşenin satırı buradan silinir; kendisi zaten katalogda ve README'de görünür.

## Önce bunlar

Seçim ölçütü: hemen her projede gerekiyor, kütüphanede karşılığı yok ve iyi yapılınca
animasyonu fark yaratıyor.

`MorphDialog`, `ToastStack`, `SpringSelect`, `FollowTooltip` ve `FlipDatePicker` bileşen
kutusunun dışına taşar. Önce [katman altyapısı](yol-haritasi.md#kutunun-dışına-taşan-bileşenler) yazılmalı.

### `ToastStack` · Bildirim Yığını

Bildirimler köşede üst üste yığılır; üstüne gelince yelpaze gibi açılır, kenara sürükleyince
gider. Başarı, hata ve yükleniyor durumları aynı bildirimin içinde birbirine dönüşür.

```ts
interface ToastStackProps extends BaseProps {
  items?: {
    id: string;
    title: string;
    text?: string;
    tone?: "info" | "success" | "error" | "loading";
  }[];
  onDismiss?: (id: string) => void;
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  /** Kendiliğinden kapanma süresi, ms. 0 ise kapanmaz. */
  duration?: number;
  /** Yığında görünen en fazla bildirim. */
  visible?: number;
}
```

- Süre, imleç üstündeyken, odak içindeyken ve sekme gizliyken durur.
- `role="status"`; yalnızca hatalar `role="alert"`. Bildirim odağı çalmaz.
- `GlassNotices`'tan farkı: o bir kart gösterisi, bu uygulamanın çağırdığı gerçek bildirim.

### `MorphDialog` · Düğmeden Açılan Pencere

Düğme büyüyerek pencereye dönüşür, kapanınca düğmeye geri küçülür. Arkadaki sayfa hafifçe
geriye çekilir.

```ts
interface MorphDialogProps extends Omit<BaseProps, "title"> {
  trigger?: ReactNode;
  title?: string;
  children?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Dışına tıklayınca kapansın mı. */
  dismissible?: boolean;
  size?: "small" | "medium" | "full";
}
```

- `<dialog>` ve `showModal()` üstüne kur: Esc, odak hapsi ve arkadaki sayfanın kapatılması
  tarayıcıdan gelir.
- Kapanınca odak düğmeye döner. Telefonda `size="full"` gibi davranır.
- Büyüme `transform` ile yapılır; genişlik ve yükseklik canlandırılmaz.

### `SpringSelect` · Yaylı Açılır Liste

Liste yaylanarak açılır, seçili satırın zemini satırlar arasında kayar. Yazınca süzer.

```ts
interface SpringSelectProps extends BaseProps {
  options?: { value: string; label: string; icon?: IconName; disabled?: boolean }[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  searchable?: boolean;
  placeholder?: string;
  name?: string; // form ile gönderilsin
}
```

- ARIA "combobox" kalıbı: ok tuşları, Home / End, yazarak atlama, Esc.
- Altında yer yoksa yukarı açılır; uzun liste kendi içinde kayar.
- `name` verilince gizli bir `<input>` ile form verisine katılır.

### `FlipDatePicker` · Yaprak Çeviren Tarih Seçici

Ay değişince takvim yaprağı çevrilir. Tek gün veya aralık seçilir; aralığın zemini günler
arasında sıvı gibi uzar.

```ts
interface FlipDatePickerProps extends BaseProps {
  mode?: "single" | "range";
  value?: string | [string, string]; // "2027-01-31"
  defaultValue?: string | [string, string];
  onValueChange?: (value: string | [string, string]) => void;
  min?: string;
  max?: string;
  locale?: string; // gün ve ay adları Intl'den gelir
  weekStart?: 0 | 1;
}
```

- Değer `Date` değil ISO metni olmalı; saat dilimi yüzünden gün kayması böyle önlenir.
- "Bugün" sunucuda bilinmez: saatlerdeki gibi hydration'dan sonra işaretlenir.
- ARIA "grid" kalıbı: oklar gün, PageUp / PageDown ay değiştirir.

### `FileDrop` · Dosya Bırakma Alanı

Dosya üstüne gelince alan ağız gibi açılır, bırakınca dosya içine düşer ve ilerleme çubuğuna
dönüşür. Resimlerin küçük görüntüsü çıkar.

```ts
interface FileDropProps extends BaseProps {
  accept?: string;
  multiple?: boolean;
  maxSize?: number; // bayt
  files?: { id: string; name: string; size: number; progress?: number; error?: string }[];
  onFiles?: (files: File[]) => void;
  onReject?: (file: File, reason: "type" | "size") => void;
  onRemove?: (id: string) => void;
}
```

- Yükleme yapmaz; dosyaları `onFiles`'a verir, ilerlemeyi dışarıdan alır.
- Gerçek bir `<input type="file">` barındırır: klavye ve ekran okuyucu onu kullanır.
- Küçük görüntülerin nesne adresleri (`URL.createObjectURL`) bileşen kalkınca bırakılır.

### `OtpInput` · Tek Kullanımlık Kod

Rakamlar kutularına zıplar. Yanlış kodda kutular sallanır, doğruda tek bir onay işaretinde
birleşir.

```ts
interface OtpInputProps extends BaseProps {
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  status?: "idle" | "checking" | "error" | "success";
  mask?: boolean;
}
```

- Tek `<input inputmode="numeric" autocomplete="one-time-code">` ve üstüne çizilen kutular:
  yapıştırma ve SMS'ten doldurma kendiliğinden çalışır.
- Durumu bileşen değil, kodu doğrulayan uygulama belirler.

### `FluidAccordion` · Akışkan Akordeon

Açılan bölüm komşularını iter, aradaki boşluk sıvı gibi kopar. Artı işareti eksiye döner.

```ts
interface FluidAccordionProps extends BaseProps {
  items?: { id: string; title: string; content: ReactNode; icon?: IconName }[];
  multiple?: boolean;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (ids: string[]) => void;
}
```

- Yükseklik için `grid-template-rows: 0fr → 1fr`; içerik ölçülmez.
- Başlıklar `<h3><button aria-expanded>`; kapalı içerik `inert`.
- İçerik kutudan uzunsa liste kutunun içinde kayar.

### `FollowTooltip` · İmleci İzleyen İpucu

İpucu imlecin peşinden gecikmeyle gelir, hızlı harekette eğilir. Hedefler arasında geçerken
kapanıp açılmaz, metni değiştirerek kayar.

```ts
interface FollowTooltipProps extends BaseProps {
  items?: { id: string; label: string; tip: ReactNode }[];
  follow?: boolean; // false: hedefin kenarına sabitlenir
  delay?: number;
  tone?: "dark" | "light" | "glass";
}
```

- Klavye odağında da açılır ve hedefe sabitlenir; Esc kapatır.
- Hedef `aria-describedby` ile ipucuna bağlanır. İçine düğme veya bağlantı konmaz.

### `LineGlow` · Parlayan Çizgi Grafik

Çizgi soldan sağa çizilir, ucunda ışık taşır. Üstüne gelince dikey çizgi en yakın noktaya
yapışır, sayı akarak değişir.

```ts
interface LineGlowProps extends BaseProps {
  data?: { label: string; value: number }[];
  series?: { name: string; values: number[]; color?: string }[];
  format?: (value: number) => string;
  curve?: "smooth" | "straight" | "step";
  showGrid?: boolean;
  onPointSelect?: (index: number) => void;
}
```

- SVG; veri değişince eski çizgi yenisine dönüşür.
- Ekran okuyucu için gizli bir `<table>`; oklarla noktalar arasında gezilir.
- Eksen etiketleri dar kutuda seyreltilir, üst üste binmez. Tek nokta, boş dizi ve negatif
  değer denenir.

### `PricingCards` · Fiyat Kartları

Aylık / yıllık anahtarı çevrilince fiyatlar yuvarlanarak değişir; önerilen kart öne çıkar ve
kenarında ışık dolaşır.

```ts
interface PricingCardsProps extends BaseProps {
  plans?: {
    id: string;
    name: string;
    monthly: number;
    yearly: number;
    features: string[];
    highlighted?: boolean;
    actionLabel?: string;
    href?: string;
  }[];
  currency?: string; // "TRY", "USD"
  locale?: string;
  period?: "monthly" | "yearly";
  defaultPeriod?: "monthly" | "yearly";
  onPeriodChange?: (period: "monthly" | "yearly") => void;
  onSelect?: (planId: string) => void;
}
```

- Fiyat `Intl.NumberFormat` ile yazılır.
- Dar kutuda kartlar yana kayar ve önerilen kart ortada başlar.

### `BeforeAfter` · Önce / Sonra

İki resmi ayıran çizgi sürüklenir. Bırakınca hafifçe yaylanır; üstüne gelinen tarafın
etiketi belirginleşir.

```ts
interface BeforeAfterProps extends BaseProps {
  before?: ImageItem;
  after?: ImageItem;
  position?: number; // 0–100
  defaultPosition?: number;
  onPositionChange?: (position: number) => void;
  orientation?: "horizontal" | "vertical";
  labels?: [string, string];
}
```

- Tutamaç `<input type="range">`: oklar ve ekran okuyucu hazır gelir.
- `touch-action: pan-y`; sayfa kaydırması takılmaz.

### `DotGlobe` · Noktalı Dünya

Noktalardan oluşan dünya döner; şehirler arasında ışık yayları çizilir. Sürükleyince çevrilir,
bırakınca savrulup yavaşlar.

```ts
interface DotGlobeProps extends CanvasEffectProps {
  markers?: { lat: number; lng: number; label?: string }[];
  arcs?: { from: [number, number]; to: [number, number] }[];
  color?: string;
  glowColor?: string;
  dots?: number; // sahneyi yeniden kurar
  interactive?: boolean;
}
```

- `ThreeHost` ve `InstancedMesh` ile: bütün noktalar tek çizim çağrısı.
- Kara maskesi küçük bir bit dizisi olarak koda gömülür; dışarıdan doku yüklenmez.
- Three.js gerektirdiği README'de ve `peerDependencies` notunda yazılır.

## Yeni kategoriler

`src/showcase/types.ts` içindeki `CATEGORIES` listesine eklenir; site ve testler oradan okur.

### Arayüz

| Bileşen            | Ne yapar                                                                             | Öne çıkan prop'lar                               | Teknik | Boy |
| ------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------ | ------ | --- |
| `CommandPalette`   | Kısayolla açılan arama ve komut penceresi; sonuçlar yazdıkça yer değiştirir          | `commands`, `hotkey`, `open`, `onRun`            | DOM    | B   |
| `PullSheet`        | Alttan çekilen panel; parmakla ara duraklara oturur, hızlı itince kapanır            | `snapPoints`, `open`, `onOpenChange`, `handle`   | DOM    | B   |
| `ContextRing`      | Sağ tıklanan yerde halka hâlinde açılan menü; yönü imlecin gidişi seçer              | `items`, `radius`, `onSelect`                    | CSS    | O   |
| `StepFlow`         | Adım göstergesi; tamamlanan adımdan sonrakine renk akar, işaret kendini çizer        | `steps`, `value`, `onValueChange`, `orientation` | SVG    | O   |
| `FoldBreadcrumbs`  | Sığmayan basamakları kâğıt gibi katlayan, tıklayınca açan konum çubuğu               | `items`, `maxVisible`, `onSelect`                | CSS    | K   |
| `LiquidPagination` | Sayfa numaraları arasında damla gibi akan seçim                                      | `count`, `page`, `onPageChange`, `siblings`      | SVG    | O   |
| `CookieBanner`     | Kabul edince ısırılan kurabiyeli çerez bildirimi; ret düğmesi aynı belirginlikte     | `text`, `onAccept`, `onReject`, `onSettings`     | SVG    | O   |
| `BellBadge`        | Yeni bildirimde sallanan zil; sayı rozeti zıplayarak artar                           | `count`, `max`, `onPress`, `color`               | SVG    | K   |
| `CopyMorph`        | Kopyalanınca ikonu onay işaretine dönüşen kod satırı                                 | `value`, `label`, `resetAfter`, `onCopy`         | SVG    | K   |
| `AvatarStack`      | Üst üste duran yüzler; üstüne gelinen öne çıkar, kalanlar yer açar                   | `people`, `max`, `size`, `onSelect`              | CSS    | K   |
| `FolderTree`       | Klasörleri açılınca dalları çizilen dosya ağacı                                      | `nodes`, `expanded`, `selected`, `onSelect`      | DOM    | O   |
| `KanbanBoard`      | Kartların eğilerek taşındığı, diğerlerinin yer açtığı pano                           | `columns`, `onMove`, `renderCard`                | DOM    | B   |
| `EmptyState`       | Boş liste, sonuç yok ve bağlantı yok durumları için canlı küçük çizimler             | `variant`, `title`, `text`, `action`             | SVG    | O   |
| `BottomDock`       | İmleç yaklaştıkça büyüyen ikonlu çubuk; açık olanın altında nokta yanar              | `items`, `magnify`, `distance`, `onSelect`       | DOM    | O   |
| `SwipeRow`         | Yana kaydırınca altından işlem çıkan liste satırı; uzağa atınca işlem yapılır        | `items`, `leftAction`, `rightAction`, `onAction` | DOM    | O   |
| `InfoPopover`      | Ok ucu hedefe sıvı gibi bağlanan bilgi balonu                                        | `trigger`, `side`, `open`, `onOpenChange`        | SVG    | O   |
| `TourGuide`        | Sayfadaki parçaları tek tek aydınlatan tanıtım turu; ışık bir hedeften ötekine kayar | `steps`, `value`, `onFinish`, `skipLabel`        | DOM    | B   |
| `OnlineStatus`     | Bağlantı kopunca kablosu çıkan, gelince takılan durum şeridi                         | `online`, `labels`, `onRetry`                    | SVG    | K   |

### Veri

| Bileşen         | Ne yapar                                                                       | Öne çıkan prop'lar                            | Teknik       | Boy |
| --------------- | ------------------------------------------------------------------------------ | --------------------------------------------- | ------------ | --- |
| `BarRise`       | Çubuklar sırayla yükselir; veri değişince boyları ve yerleri akar              | `data`, `horizontal`, `format`, `onSelect`    | SVG          | O   |
| `BarRace`       | Zamanla birbirini geçen çubuklar; oynat, duraklat ve yıl kaydırıcısı           | `frames`, `playing`, `top`, `onFrameChange`   | DOM          | B   |
| `DonutSplit`    | Halka grafik; seçilen dilim ayrılır, ortadaki sayı ona döner                   | `data`, `value`, `thickness`, `onValueChange` | SVG          | O   |
| `GaugeNeedle`   | İbresi yaylanarak oturan gösterge; tehlike bölgesine girince titrer            | `value`, `min`, `max`, `zones`, `unit`        | SVG          | O   |
| `HeatCalendar`  | Yılın günlerini renklendiren ısı haritası; gün üstüne gelince bilgi verir      | `data`, `year`, `colors`, `onSelect`          | SVG          | O   |
| `SparkCards`    | İçinde küçük çizgi grafik olan sayı kartları; artış yeşil, düşüş kırmızı akar  | `items`, `format`, `onSelect`                 | SVG          | K   |
| `RadarWeb`      | Örümcek ağı grafiği; iki seri üst üste karşılaştırılır                         | `axes`, `series`, `max`                       | SVG          | O   |
| `BubblePack`    | Büyüklüğüne göre yerleşen, birbirini iten baloncuklar                          | `data`, `colors`, `onSelect`                  | Canvas       | B   |
| `SankeyFlow`    | Kaynaktan hedefe akan kalın şeritler; içinden parçacıklar geçer                | `nodes`, `links`, `speed`                     | Canvas       | B   |
| `CandleChart`   | Mum grafiği; yeni mum canlı büyür, yakınlaştırılır                             | `candles`, `range`, `onRangeChange`           | Canvas       | B   |
| `TickerTape`    | Akan fiyat şeridi; değişen fiyatın rakamları döner, zemini kısa süre parlar    | `items`, `speed`, `onSelect`                  | DOM          | O   |
| `ActivityRings` | İç içe üç hedef halkası; tamamlanan kendi üstünden taşar                       | `rings`, `thickness`, `celebrate`             | SVG          | K   |
| `DotMap`        | Noktalı dünya haritası; ülkeler değere göre parlar, olay yerinde halka yayılır | `values`, `pings`, `color`, `onSelect`        | Canvas       | O   |
| `PollBars`      | Oy verince yüzdelere dönüşen anket seçenekleri                                 | `options`, `value`, `onVote`, `total`         | CSS          | K   |
| `TreemapBlocks` | Oranlı kutular; birine tıklayınca içine girilir                                | `data`, `path`, `onPathChange`                | DOM          | B   |
| `WeatherWeek`   | Haftalık hava; günün sahnesinde yağmur, güneş ya da kar oynar                  | `days`, `unit`, `value`, `onValueChange`      | DOM + Canvas | O   |
| `FunnelDrop`    | Adımlar arasında kaybı taşan damlalarla gösteren huni                          | `steps`, `format`                             | Canvas       | O   |
| `WordCloud`     | Kelimeler sıklığına göre yerleşir, üstüne gelince öne çıkar                    | `words`, `colors`, `onSelect`                 | DOM          | O   |

### Medya

Tarayıcılar sesi ancak kullanıcı dokunduktan sonra açar; hepsi ilk anda sessiz bir gösteri
oynatır. Mikrofon ve kamera yalnızca düğmeye basınca istenir, kayıt bir yere gönderilmez.

| Bileşen          | Ne yapar                                                                 | Öne çıkan prop'lar                                  | Teknik       | Boy |
| ---------------- | ------------------------------------------------------------------------ | --------------------------------------------------- | ------------ | --- |
| `VinylPlayer`    | Plak döner, iğne iner; plağı elle çevirince şarkı ileri geri sarar       | `tracks`, `index`, `playing`, `onIndexChange`       | DOM          | B   |
| `CassetteDeck`   | Makaraları kalan süreye göre kalınlaşan kaset                            | `tracks`, `playing`, `color`, `onPlayingChange`     | SVG          | O   |
| `WaveformPlayer` | Dalga biçiminden sarılan ses çubuğu                                      | `src`, `peaks`, `barWidth`, `onTimeChange`          | Canvas       | O   |
| `VoiceMessage`   | Basılı tutarak ses kaydı; sola kaydırınca iptal, yukarı kaydırınca kilit | `maxSeconds`, `onRecord`, `onCancel`                | DOM + Canvas | B   |
| `MicAura`        | Sese göre kabaran renkli küre; sessizken nefes alır                      | `active`, `colors`, `sensitivity`, `onActiveChange` | Canvas       | O   |
| `EqualizerBars`  | Ses ya da hazır ritimle oynayan çubuklar; tepe noktaları yavaş düşer     | `bars`, `source`, `colors`, `gap`                   | Canvas       | K   |
| `LyricsScroll`   | Söz satırları zamanı gelince büyür, heceler dolar                        | `lines`, `time`, `onSeek`                           | DOM          | O   |
| `PianoKeys`      | Çalınabilen piyano; basılan tuştan nota havalanır                        | `octaves`, `sound`, `labels`, `onNote`              | DOM          | O   |
| `DrumPads`       | 16'lı ritim makinesi; adımlar ışıkla ilerler                             | `kit`, `pattern`, `tempo`, `onPatternChange`        | DOM          | B   |
| `VideoFrame`     | Oynat düğmesi kumandalara dönüşen video; sararken küçük kare gösterir    | `src`, `poster`, `captions`, `chapters`             | DOM          | B   |
| `RadioDial`      | Frekans düğmesi; istasyon arasında cızırtı, üstünde netlik               | `stations`, `value`, `onValueChange`                | SVG          | O   |

### Bölüm

Bir sayfanın bütün bir bölümünü karşılayan geniş bileşenler.

| Bileşen           | Ne yapar                                                                        | Öne çıkan prop'lar                       | Teknik | Boy |
| ----------------- | ------------------------------------------------------------------------------- | ---------------------------------------- | ------ | --- |
| `TestimonialWall` | Farklı hızda akan sütunlarda yorumlar; üstüne gelinen durur ve büyür            | `items`, `columns`, `speed`              | CSS    | O   |
| `FeatureBento`    | Her gözünde küçük bir canlı gösteri olan özellik ızgarası                       | `items`, `layout`, `onSelect`            | CSS    | O   |
| `TimelinePath`    | Kaydırdıkça çizilen yol üzerinde duraklar                                       | `items`, `curve`, `color`                | SVG    | O   |
| `TeamHover`       | İsim listesinde gezince kişinin resmi imlecin yanında belirir                   | `people`, `onSelect`                     | DOM    | K   |
| `HeroSplit`       | Ortadan ikiye ayrılan açılış; iki taraf ters yönde kayar                        | `left`, `right`, `ratio`                 | DOM    | O   |
| `LostInSpace`     | 404 sayfası: ipi kopmuş astronot, sürüklenebilir gezegenler                     | `code`, `title`, `action`                | SVG    | O   |
| `FooterReveal`    | Sayfanın altından perde gibi açılan kapanış bölümü; dev yazı harf harf yükselir | `brand`, `links`, `background`           | DOM    | O   |
| `MailboxSignup`   | E-posta yazılınca zarfa girip posta kutusuna düşen bülten formu                 | `onSubmit`, `placeholder`, `successText` | SVG    | O   |
| `CompareTable`    | Paket karşılaştırma; sütun başlığı yapışır, farklı satırlar vurgulanır          | `plans`, `rows`, `onlyDifferences`       | DOM    | O   |
| `AnnouncementBar` | Üstte dönen duyurular; kapanınca sayfa yumuşakça yukarı gelir                   | `items`, `interval`, `onDismiss`         | CSS    | K   |
| `ChangelogFeed`   | Sürüm notları; yeni olanların işareti yanar, türüne göre süzülür                | `entries`, `filter`, `onFilterChange`    | DOM    | O   |
| `LogoReveal`      | Gri logolar sırayla renklenir, üstüne gelince kısa bilgi açılır                 | `logos`, `interval`, `onSelect`          | CSS    | K   |
| `OfficeMap`       | Çizim harita üstünde düşen iğneler; seçilen ofise yaklaşılır                    | `places`, `value`, `onValueChange`       | SVG    | O   |

## Mevcut kategorilere eklenecekler

### Kart

| Bileşen         | Ne yapar                                                                   | Öne çıkan prop'lar                        | Teknik | Boy |
| --------------- | -------------------------------------------------------------------------- | ----------------------------------------- | ------ | --- |
| `HoloCard`      | Eğince gökkuşağı gibi parlayan koleksiyon kartı                            | `image`, `pattern`, `shine`, `tilt`       | CSS    | O   |
| `SwipeDeck`     | Sağa ya da sola atılan kart destesi; geri al düğmesi son kartı getirir     | `cards`, `onSwipe`, `onUndo`, `threshold` | DOM    | O   |
| `EnvelopeCard`  | Zarf açılır, mektup yükselip okunacak boya gelir                           | `message`, `seal`, `open`, `onOpenChange` | CSS    | O   |
| `BookOpen`      | Kapağı açılan, sayfaları eğilen kitap                                      | `cover`, `pages`, `page`, `onPageChange`  | CSS    | O   |
| `LanyardBadge`  | İpte sallanan yaka kartı; çekip bırakınca fizikle sallanır                 | `name`, `jobTitle`, `photo`, `strapColor` | Canvas | B   |
| `FolderPeek`    | Üstüne gelince içinden kâğıtlar çıkan klasörler                            | `folders`, `onSelect`, `color`            | CSS    | K   |
| `RecipeCard`    | Malzemeler tıklandıkça tencereye düşer, adımlar sırayla açılır             | `ingredients`, `steps`, `servings`        | SVG    | O   |
| `EventCard`     | Takvim yaprağı gibi yırtılan etkinlik kartı; "katıl" deyince damga basılır | `date`, `title`, `joined`, `onJoin`       | CSS    | O   |
| `ProductSwatch` | Renk seçince ürünün boyası dalga gibi değişen ürün kartı                   | `colors`, `price`, `image`, `onAdd`       | SVG    | O   |
| `GlitchCard`    | Gösterilen kart yatay şeritlere ayrılıp bir sonrakine birleşir             | `cards`, `interval`, `slices`             | CSS    | K   |

### Buton

| Bileşen          | Ne yapar                                                                      | Öne çıkan prop'lar                          | Teknik       | Boy |
| ---------------- | ----------------------------------------------------------------------------- | ------------------------------------------- | ------------ | --- |
| `SwipeConfirm`   | Tutamağı sona kadar kaydırınca onaylar; yarıda bırakınca geri yaylanır        | `label`, `doneLabel`, `onConfirm`, `status` | DOM          | O   |
| `HoldButton`     | Basılı tutunca dolan, erken bırakınca boşalan düğme; silme işlemleri için     | `duration`, `label`, `onHold`, `color`      | SVG          | K   |
| `CartButton`     | Ürün sepete düşer, sepet kayıp gider, düğme "eklendi" olur                    | `label`, `count`, `onAdd`, `status`         | SVG          | O   |
| `SendPlane`      | Düğme kâğıt uçağa katlanıp uçar                                               | `label`, `sentLabel`, `status`, `onSend`    | SVG          | O   |
| `TrashButton`    | Kapağı açılan çöp kutusu; harfler içine dökülür                               | `label`, `onDelete`, `undoLabel`            | SVG          | O   |
| `RocketButton`   | Geri sayıp fırlayan roket; duman düğmenin altında kalır                       | `label`, `onLaunch`, `countdown`            | DOM + Canvas | O   |
| `ZipperButton`   | Fermuarı açılınca altındaki ikinci yazı görünen düğme                         | `label`, `innerLabel`, `teethColor`         | SVG          | O   |
| `PlayPauseMorph` | Oynat ve duraklat biçimleri birbirine akan düğme; çevresinde ilerleme halkası | `playing`, `progress`, `onPlayingChange`    | SVG          | K   |
| `LikeBurst`      | Kalp dolarken halka ve parçacık saçar; sayı yukarı kayar                      | `liked`, `count`, `icon`, `onLikedChange`   | SVG          | K   |
| `UndoButton`     | İşlem yapılmadan önce birkaç saniye "geri al" diye geri sayar                 | `seconds`, `label`, `onCommit`, `onUndo`    | SVG          | O   |
| `JellyPress`     | Basılan yerden ezilip titreyen jöle düğme                                     | `label`, `color`, `stiffness`               | SVG          | O   |
| `RecordButton`   | Basınca kareye dönüşen kayıt düğmesi; çevresinde ses düzeyi                   | `recording`, `level`, `onRecordingChange`   | SVG          | K   |

### Menü

| Bileşen           | Ne yapar                                                              | Öne çıkan prop'lar                          | Teknik | Boy |
| ----------------- | --------------------------------------------------------------------- | ------------------------------------------- | ------ | --- |
| `CurtainMenu`     | Perde gibi inen tam ekran menü; satırlar sırayla yükselir             | `items`, `open`, `onOpenChange`, `origin`   | CSS    | O   |
| `MegaPanel`       | Başlıklar arasında gezince boyu ve içeriği akarak değişen geniş panel | `sections`, `value`, `onValueChange`        | DOM    | B   |
| `WheelPicker`     | Parmakla çevrilen, tık tık oturan tambur seçici                       | `options`, `value`, `onValueChange`, `loop` | DOM    | O   |
| `MetroNav`        | Bölümleri metro hattı olarak gösteren gezinme; tren durağa gider      | `stations`, `value`, `lineColor`            | SVG    | O   |
| `BookTabs`        | Defter kenarındaki renkli ayraçlar; seçince sayfa çevrilir            | `tabs`, `value`, `onValueChange`            | CSS    | O   |
| `OrbitNav`        | Bağlantıların gezegen gibi döndüğü menü; yaklaşınca yörünge yavaşlar  | `items`, `speed`, `onSelect`                | DOM    | O   |
| `FilmstripMenu`   | Kareleri yana kayan film şeridi menüsü                                | `items`, `value`, `onValueChange`           | CSS    | K   |
| `HideOnScrollBar` | Aşağı inerken küçülen, yukarı çıkarken dönen üst çubuk                | `items`, `brand`, `threshold`               | DOM    | O   |

### Form

| Bileşen         | Ne yapar                                                               | Öne çıkan prop'lar                             | Teknik | Boy |
| --------------- | ---------------------------------------------------------------------- | ---------------------------------------------- | ------ | --- |
| `TimeDial`      | Saat kadranından saat ve dakika seçme; akrep parmağı izler             | `value`, `step`, `hour12`, `onValueChange`     | SVG    | O   |
| `RangeTrack`    | İki uçlu aralık; uçlar yaklaşınca etiketleri birleşir                  | `value`, `min`, `max`, `step`, `histogram`     | DOM    | O   |
| `KnobDial`      | Çevrilen düğme; çevresindeki ışıklar değere göre yanar                 | `value`, `min`, `max`, `detents`               | SVG    | O   |
| `StarRating`    | Yarım yıldız da seçilebilen puanlama; seçilen yıldızlar sırayla zıplar | `value`, `count`, `half`, `onValueChange`      | SVG    | K   |
| `MoodSlider`    | Kaydırdıkça ifadesi üzgünden mutluya akan yüz                          | `value`, `labels`, `onValueChange`             | SVG    | K   |
| `TagInput`      | Yazılan kelime etikete dönüşür; silinince patlar                       | `value`, `suggestions`, `max`, `onValueChange` | DOM    | O   |
| `SignaturePad`  | Hıza göre incelen mürekkepli imza alanı; SVG ya da PNG verir           | `color`, `onChange`, `clearLabel`              | Canvas | O   |
| `SearchExpand`  | Büyütecin sapından çıkan arama kutusu; öneriler altında belirir        | `value`, `suggestions`, `onSearch`             | SVG    | O   |
| `SunMoonToggle` | Güneşin aya, gökyüzünün geceye döndüğü tema anahtarı                   | `checked`, `onCheckedChange`, `label`          | CSS    | K   |
| `PatternLock`   | Noktalar arasında çizilen kilit deseni; yanlışta çizgi kopar           | `size`, `onComplete`, `status`                 | SVG    | O   |
| `StepForm`      | Soruları tek tek kaydırarak soran form; ilerleme çubuğu dolar          | `steps`, `value`, `onSubmit`, `validate`       | DOM    | B   |
| `CountryPhone`  | Bayrak ve ülke kodu seçilen telefon alanı; numarayı yazarken biçimler  | `value`, `country`, `onValueChange`            | DOM    | B   |
| `SeatMap`       | Salon planından koltuk seçme; seçilenler sepete uçar                   | `rows`, `taken`, `value`, `max`                | SVG    | O   |
| `PixelEditor`   | Küçük piksel çizim tahtası; renk paleti ve geri al                     | `size`, `palette`, `value`, `onValueChange`    | Canvas | O   |

### Metin

| Bileşen          | Ne yapar                                                          | Öne çıkan prop'lar                       | Teknik | Boy |
| ---------------- | ----------------------------------------------------------------- | ---------------------------------------- | ------ | --- |
| `SplitFlapText`  | Havaalanı panosu gibi yaprak yaprak dönen harfler                 | `lines`, `interval`, `charset`           | CSS    | O   |
| `TypewriterText` | Yazan, silen, duraksayan ve arada yanlış yapan daktilo            | `phrases`, `typos`, `speed`, `cursor`    | DOM    | K   |
| `GlitchText`     | Kısa aralıklarla renk kanalları ayrılan yazı                      | `text`, `colors`, `interval`, `strength` | CSS    | K   |
| `HandwriteText`  | El yazısıyla çizilen kelime; kalem ucu yazıyı izler               | `text`, `strokeWidth`, `color`           | SVG    | B   |
| `FireText`       | Harflerin üst kenarından alev yükselir, imleçle savrulur          | `text`, `colors`, `heat`                 | Canvas | O   |
| `ShatterText`    | Tıklayınca cam gibi kırılıp yeniden toplanan yazı                 | `words`, `shards`, `gravity`             | Canvas | O   |
| `VideoText`      | İçinden görüntü ya da gradyan akan dev harfler                    | `text`, `media`, `fallback`              | SVG    | O   |
| `WordMorph`      | Ortak harfleri yerinde kalarak bir kelimeden ötekine dönüşen yazı | `words`, `interval`, `align`             | DOM    | O   |
| `MagnetLetters`  | Buzdolabı mıknatısı harfleri; sürüklenir, çift tıkla sıraya döner | `text`, `colors`, `onArrange`            | DOM    | O   |
| `ChalkText`      | Kara tahtaya tozuyla yazılan, silgiyle silinen yazı               | `lines`, `color`, `boardColor`           | Canvas | O   |
| `SandText`       | Kum taneleri harfi kurar, rüzgârla dağılıp yenisini kurar         | `words`, `grains`, `wind`                | Canvas | O   |
| `WeightWave`     | İmlece yaklaştıkça kalınlaşan değişken yazı tipi harfleri         | `text`, `min`, `max`, `radius`           | DOM    | K   |
| `EmbroideryText` | İğne iplikle işlenen yazı; dikişler ışığa göre parlar             | `text`, `threadColor`, `fabricColor`     | Canvas | B   |
| `HighlightText`  | Kaydırınca satırların altını fosforlu kalemle çizer               | `text`, `marks`, `color`                 | SVG    | K   |

### Slider

| Bileşen           | Ne yapar                                                              | Öne çıkan prop'lar                        | Teknik   | Boy |
| ----------------- | --------------------------------------------------------------------- | ----------------------------------------- | -------- | --- |
| `CoverflowSlider` | Ortadaki düz, yandakiler yatık duran kapaklar; zeminde yansır         | `items`, `index`, `tilt`, `onIndexChange` | CSS      | O   |
| `PageTurn`        | Köşesinden tutulup kıvrılan dergi sayfaları                           | `pages`, `index`, `onIndexChange`         | Canvas   | B   |
| `StorySlides`     | Üstünde süre çubukları olan hikâyeler; basılı tutunca durur           | `stories`, `duration`, `onFinish`         | DOM      | O   |
| `WarpSlider`      | Resimler arasında dalgalanarak geçiş                                  | `items`, `index`, `strength`              | Three.js | O   |
| `TimelineSlider`  | Yıllar üstünde gezilen slider; zemin dönemin rengini alır             | `items`, `index`, `onIndexChange`         | DOM      | O   |
| `TileFlipSlider`  | Resim karolara ayrılır, karolar dalga hâlinde dönüp yenisini gösterir | `items`, `rows`, `columns`, `origin`      | CSS      | O   |
| `ElasticStrip`    | Uçta esneyen, savrulunca hızına göre eğilen resim şeridi              | `items`, `gap`, `skew`                    | DOM      | O   |
| `ThumbRail`       | Küçük resim seçilince yerinden büyüyerek sahneye geçen galeri         | `items`, `index`, `position`              | DOM      | O   |

### Görsel

| Bileşen           | Ne yapar                                                                 | Öne çıkan prop'lar                       | Teknik   | Boy |
| ----------------- | ------------------------------------------------------------------------ | ---------------------------------------- | -------- | --- |
| `LoupeImage`      | Büyüteçle gezilen resim; tekerlek yakınlaştırır, kenarda kırılma görünür | `src`, `zoom`, `size`                    | CSS      | O   |
| `HalftoneImage`   | Resmi gazete noktalarına çevirir; imleç çevresinde noktalar büyür        | `src`, `dotSize`, `colors`, `angle`      | Canvas   | O   |
| `AsciiImage`      | Resmi harflerle çizer; üstüne gelince gerçeği görünür                    | `src`, `charset`, `cellSize`             | Canvas   | O   |
| `JigsawImage`     | Yapboz parçaları uçuşup resmi tamamlar                                   | `src`, `pieces`, `interval`              | Canvas   | O   |
| `DepthPhoto`      | Derinlik haritasıyla imlece göre kayan fotoğraf                          | `src`, `depth`, `strength`               | Three.js | O   |
| `MosaicWall`      | Küçük resimlerden oluşan büyük resim; yaklaşınca tek tek görünür         | `images`, `target`, `zoom`               | Canvas   | B   |
| `PeelSticker`     | Köşesinden soyulan çıkartma; bırakınca yapışır                           | `src`, `backColor`, `corner`             | CSS      | O   |
| `LenticularImage` | Eğince bir resimden ötekine geçen çizgili kart                           | `images`, `stripes`, `angle`             | CSS      | K   |
| `RippleImage`     | Dokununca suya taş düşmüş gibi dalgalanan resim                          | `src`, `strength`, `damping`             | Canvas   | O   |
| `HotspotImage`    | Resimdeki noktalar açılınca bilgi kartı çıkar, resim o yöne kayar        | `src`, `spots`, `value`, `onValueChange` | DOM      | O   |

### Kaydırma

Ortak `useScrollProgress` üstüne kurulur.

| Bileşen          | Ne yapar                                                            | Öne çıkan prop'lar                 | Teknik | Boy |
| ---------------- | ------------------------------------------------------------------- | ---------------------------------- | ------ | --- |
| `StickyStack`    | Kaydırdıkça üst üste binen, alttakileri küçülen kartlar             | `cards`, `offset`, `scale`         | CSS    | K   |
| `ZoomThrough`    | Harfin içinden geçip sonraki sahneye varan yakınlaşma               | `text`, `scene`, `focus`           | SVG    | O   |
| `TextFill`       | Paragrafın kelimeleri okundukça koyulaşır                           | `text`, `from`, `to`               | DOM    | K   |
| `SideStory`      | Dikey kaydırmayı yana giden bir hikâyeye çevirir                    | `panels`, `length`                 | DOM    | O   |
| `PinnedSteps`    | Solda metin akarken sağdaki çizim adım adım değişir                 | `steps`, `renderStage`             | DOM    | O   |
| `FrameSequence`  | Kaydırmayı kare kare çizilen bir harekete bağlar                    | `frames`, `draw`, `length`         | Canvas | O   |
| `DepthTunnel`    | Resimlerin arasından ileri uçulan tünel                             | `images`, `depth`, `spread`        | CSS    | O   |
| `LayerPeel`      | Bölümler soğan zarı gibi köşeden soyulur                            | `sections`, `corner`               | CSS    | O   |
| `TiltRows`       | Ters yönde kayan eğik resim sıraları                                | `rows`, `angle`, `speed`           | CSS    | K   |
| `ElevatorFloors` | Asansörle katlar arasında inip çıkan bölümler; kat göstergesi döner | `floors`, `value`, `onValueChange` | DOM    | O   |

### İmleç

| Bileşen               | Ne yapar                                                           | Öne çıkan prop'lar               | Teknik | Boy |
| --------------------- | ------------------------------------------------------------------ | -------------------------------- | ------ | --- |
| `FrostWipe`           | Buğulu camı parmakla silme; cam yavaşça yeniden buğulanır          | `scene`, `frost`, `recover`      | Canvas | O   |
| `ImageTrail`          | İmlecin ardında resimler belirip söner                             | `images`, `spacing`, `life`      | DOM    | K   |
| `ConstellationCursor` | Yakındaki yıldızları çizgiyle birleştirip takımyıldızı kurar       | `stars`, `reach`, `color`        | Canvas | O   |
| `SandDraw`            | Kuma çizilen iz; dalga gelip siler                                 | `wave`, `toolWidth`, `sandColor` | Canvas | O   |
| `WaterTouch`          | İmlecin yardığı su yüzeyi; ışık kırılır                            | `color`, `damping`, `dropEvery`  | Canvas | O   |
| `BlobCursor`          | Düğmelere yaklaşınca onların biçimini alan damla imleç             | `targets`, `color`, `stick`      | SVG    | O   |
| `NoodleArm`           | İmlece uzanan esnek kol; yetişemeyince parmaklarını oynatır        | `color`, `length`, `handStyle`   | SVG    | O   |
| `BlackHole`           | Yazı ve noktaları içine çeken, bırakınca geri püskürten kara delik | `mass`, `particles`, `text`      | Canvas | O   |
| `FireflyJar`          | Ateş böcekleri imlece toplanır; tıklayınca kavanoza girer          | `count`, `color`, `jar`          | Canvas | O   |
| `PaintRoller`         | Boya rulosuyla duvar boyanır, altından desen çıkar                 | `colors`, `pattern`, `width`     | Canvas | O   |

### Arka plan

| Bileşen        | Ne yapar                                                 | Öne çıkan prop'lar               | Teknik | Boy |
| -------------- | -------------------------------------------------------- | -------------------------------- | ------ | --- |
| `AuroraVeil`   | Dağların üstünde perde gibi dalgalanan kutup ışıkları    | `colors`, `reach`, `stars`       | Canvas | O   |
| `TopoLines`    | Yavaşça değişen yükselti eğrileri                        | `levels`, `color`, `scale`       | Canvas | O   |
| `LavaLamp`     | Yükselip birleşen, soğuyup inen lav topları              | `colors`, `blobs`, `heat`        | Canvas | O   |
| `MeshGlow`     | Yumuşak renk bulutlarının iç içe aktığı gradyan zemin    | `colors`, `softness`, `grain`    | CSS    | K   |
| `OceanSwell`   | Gün batımında katman katman dalgalar ve sandal           | `colors`, `waves`, `boat`        | Canvas | O   |
| `GrassField`   | Rüzgârda yatan ot tarlası; imleç geçince ezilip kalkar   | `density`, `wind`, `colors`      | Canvas | O   |
| `AutumnLeaves` | Dönerek düşen, zeminde biriken yapraklar; imleç savurur  | `colors`, `wind`, `pile`         | Canvas | O   |
| `BirdFlock`    | Birlikte dönen kuş sürüsü; imleçten kaçar                | `count`, `color`, `cohesion`     | Canvas | O   |
| `JellyDeep`    | Derin suda açılıp kapanarak yüzen denizanaları           | `count`, `colors`, `glow`        | Canvas | O   |
| `KoiPond`      | Nilüferlerin altında yüzen balıklar; yem atınca toplanır | `fish`, `colors`, `onFeed`       | Canvas | B   |
| `CircuitPulse` | Devre yollarında ilerleyen ışıklar; düğümlerde parlar    | `color`, `density`, `pulses`     | SVG    | O   |
| `TruchetTiles` | Dönen karolarla durmadan değişen sonsuz labirent         | `tileSize`, `colors`, `interval` | Canvas | K   |
| `VoronoiGlass` | Hücreleri yavaşça kayan vitray                           | `cells`, `colors`, `leadWidth`   | Canvas | O   |
| `LifeGrid`     | Conway'in yaşam oyunu; imleçle hücre eklenir             | `cellSize`, `rate`, `colors`     | Canvas | O   |
| `PaperPlanes`  | Kâğıt uçaklar izlerini bırakıp süzülür                   | `count`, `color`, `wind`         | Canvas | O   |
| `CityBokeh`    | Yağmurlu camın ardında bulanık şehir ışıkları            | `colors`, `count`, `blur`        | Canvas | K   |

### Döngü

| Bileşen          | Ne yapar                                                 | Öne çıkan prop'lar              | Teknik   | Boy |
| ---------------- | -------------------------------------------------------- | ------------------------------- | -------- | --- |
| `PendulumWave`   | Farklı boydaki sarkaçlar desenden desene geçer           | `count`, `colors`, `period`     | Canvas   | K   |
| `NewtonCradle`   | Birbirine çarpan çelik toplar; top çekilip bırakılabilir | `balls`, `lift`, `interactive`  | DOM      | O   |
| `GearTrain`      | Birbirini doğru oranda çeviren dişliler                  | `gears`, `color`, `teeth`       | SVG      | O   |
| `SpirographLoop` | Kalemin çizip bitince yenisine geçtiği spirograf         | `shapes`, `color`, `lineWidth`  | Canvas   | K   |
| `Tesseract`      | Kendi içinden geçen dört boyutlu küp                     | `color`, `lineWidth`, `glow`    | Canvas   | O   |
| `MobiusTrain`    | Möbius şeridinde hiç bitmeyen tren yolculuğu             | `color`, `trains`, `trackColor` | Three.js | O   |
| `DominoLoop`     | Devrilip arkadan kalkan sonsuz domino halkası            | `count`, `colors`               | CSS      | O   |
| `MarbleTrack`    | Zikzak raylardan yuvarlanan bilye asansörle başa döner   | `marbles`, `colors`             | SVG      | O   |
| `LissajousKnot`  | Kalınlığı değişen ışıklı düğüm eğrisi                    | `x`, `y`, `color`, `tail`       | Canvas   | K   |

### Yükleyici

| Bileşen           | Ne yapar                                                         | Öne çıkan prop'lar                        | Teknik | Boy |
| ----------------- | ---------------------------------------------------------------- | ----------------------------------------- | ------ | --- |
| `SkeletonShimmer` | Kart, liste ve metin iskeleti; içerik gelince yerine erir        | `variant`, `loading`, `lines`, `children` | CSS    | O   |
| `HourglassFlip`   | Kumu akan, bitince ters dönen kum saati                          | `progress`, `sandColor`, `glassColor`     | SVG    | O   |
| `HamsterWheel`    | Çarkında koşan hamster; ilerleme arttıkça hızlanır               | `progress`, `furColor`                    | SVG    | O   |
| `PanFlip`         | Tavada havaya atılan krep                                        | `color`, `label`                          | CSS    | K   |
| `PencilSketch`    | Kendi dairesini çizip silen kalem                                | `color`, `label`                          | SVG    | K   |
| `TruckDelivery`   | İlerlemeyle yol alan kamyon; bitince koliyi bırakır              | `progress`, `color`, `doneLabel`          | SVG    | O   |
| `DnaHelix`        | Dönen çift sarmal; ilerleme basamakları renklendirir             | `progress`, `colors`                      | CSS    | K   |
| `BlockBuilder`    | Düşen bloklarla kurulan kule                                     | `progress`, `colors`                      | CSS    | O   |
| `TopProgress`     | Sayfa üstünde akan ince ilerleme çizgisi; bitince parlayıp söner | `progress`, `color`, `thickness`          | CSS    | K   |
| `PlugConnect`     | Fiş prize yaklaşır, bağlanınca kıvılcım çıkar                    | `status`, `color`                         | SVG    | O   |

### Çizim

| Bileşen          | Ne yapar                                                                   | Öne çıkan prop'lar                  | Teknik | Boy |
| ---------------- | -------------------------------------------------------------------------- | ----------------------------------- | ------ | --- |
| `Aquarium`       | Balıkları, yosunu ve kabarcıklarıyla akvaryum; cama vurunca kaçışırlar     | `fish`, `light`, `onTap`            | Canvas | B   |
| `SnowGlobe`      | Sallayınca karı savrulan cam küre                                          | `scene`, `flakes`, `baseColor`      | Canvas | O   |
| `CatWindow`      | Pencerede kuyruğunu sallayan kedi; imleci gözüyle izler, tıklayınca mırlar | `furColor`, `time`, `onPet`         | SVG    | O   |
| `TrainWindow`    | Tren penceresinden akan manzara; mevsim ve saat değişir                    | `season`, `time`, `speed`           | Canvas | O   |
| `CoffeeMachine`  | Düğmesine basınca fincanı dolduran kahve makinesi                          | `drink`, `onReady`, `color`         | SVG    | O   |
| `GrowingPlant`   | Değerle büyüyen saksı bitkisi; susuz kalınca boynunu büker                 | `growth`, `thirsty`, `potColor`     | SVG    | O   |
| `RetroComputer`  | Ekranında yazı akan eski bilgisayar; tuşlara basınca yazar                 | `lines`, `screenColor`, `onCommand` | DOM    | O   |
| `FerrisWheel`    | Gece lunaparkında ışıkları desen değiştiren dönme dolap                    | `cabins`, `colors`, `speed`         | SVG    | O   |
| `VendingMachine` | Seçilen ürünü düşüren otomat                                               | `items`, `onSelect`, `color`        | DOM    | O   |
| `WindmillHill`   | Rüzgâra göre dönen değirmenler ve kayan bulut gölgeleri                    | `wind`, `time`, `count`             | SVG    | K   |
| `RocketLaunch`   | Geri sayım, ateşleme ve buluta karışan kalkış                              | `countdown`, `onLaunch`, `color`    | Canvas | O   |
| `MusicBox`       | Kolu çevrilince dönen balerinli müzik kutusu                               | `tune`, `playing`, `color`          | SVG    | O   |

### Saat ve sayaç

| Bileşen         | Ne yapar                                                    | Öne çıkan prop'lar                        | Teknik | Boy |
| --------------- | ----------------------------------------------------------- | ----------------------------------------- | ------ | --- |
| `FlipClock`     | Yaprakları devrilen masa saati                              | `timeZone`, `showSeconds`, `color`        | CSS    | O   |
| `WordClock`     | Saati harf ızgarasında cümleyle söyler; Türkçe ve İngilizce | `language`, `color`, `timeZone`           | CSS    | O   |
| `WorldClocks`   | Şehirlerin saati; dünya haritasında gece çizgisi ilerler    | `cities`, `hour12`, `onSelect`            | SVG    | O   |
| `PomodoroTimer` | Domates gibi kurulup çevrilen çalışma sayacı                | `work`, `rest`, `rounds`, `onPhaseChange` | SVG    | O   |
| `Stopwatch`     | Tur tutan kronometre; turlar listeye düşer                  | `running`, `laps`, `onLap`                | SVG    | O   |
| `SandTimer`     | Gerçekten akan, çevrilince geri dolan kum saati             | `duration`, `onFinish`, `sandColor`       | Canvas | O   |
| `NixieClock`    | Cam tüplerde turuncu yanan rakamlar                         | `timeZone`, `flicker`, `color`            | CSS    | O   |
| `MoonPhase`     | Bugünkü ay evresi; tarih çizgisiyle ileri geri gidilir      | `date`, `onDateChange`, `hemisphere`      | Canvas | O   |
| `SunArc`        | Güneşin gün içindeki yolu; doğuş ve batış saatleri          | `sunrise`, `sunset`, `now`                | SVG    | K   |
| `YearDots`      | Yılın günlerini nokta nokta gösterir; geçenler doluyor      | `year`, `marks`, `color`                  | SVG    | K   |
| `CuckooClock`   | Saat başı kuşu çıkan duvar saati; kuş elle de çağrılır      | `timeZone`, `color`, `onHour`             | SVG    | O   |
| `TearCalendar`  | Her gün bir yaprağı koparılan takvim                        | `date`, `notes`, `onTear`                 | CSS    | O   |

### Oyun

| Bileşen        | Ne yapar                                                  | Öne çıkan prop'lar                      | Teknik | Boy |
| -------------- | --------------------------------------------------------- | --------------------------------------- | ------ | --- |
| `SnakeGame`    | Yumuşak dönen yılan; kaydırma hareketi ve oklarla oynanır | `gridSize`, `speed`, `walls`, `onScore` | Canvas | O   |
| `Merge2048`    | Birleşen sayı karoları; geri al hakkı var                 | `size`, `target`, `undos`, `onScore`    | DOM    | O   |
| `BrickBreaker` | Tuğla kırma; düşen ödüller topu ve çubuğu değiştirir      | `level`, `lives`, `onWin`, `onScore`    | Canvas | O   |
| `MineField`    | Mayın tarlası; ilk tıklama hep güvenli                    | `columns`, `rows`, `mines`, `onEnd`     | DOM    | O   |
| `SimonLights`  | Işık ve ses sırasını aklında tutma oyunu                  | `colors`, `sound`, `onRound`            | DOM    | K   |
| `WordGuess`    | Altı denemede kelime bulma; Türkçe harfli klavye          | `answer`, `words`, `tries`, `onEnd`     | DOM    | O   |
| `FourInRow`    | Dört taşı sıralama; bilgisayara ya da arkadaşa karşı      | `mode`, `level`, `colors`, `onEnd`      | DOM    | O   |
| `ReactionTest` | Renk değişince dokun; süreler çubuklarla karşılaştırılır  | `rounds`, `onResult`                    | DOM    | K   |
| `TowerStack`   | Sallanan katları üst üste oturtma; taşan kısım kesilir    | `speed`, `colors`, `onScore`            | Canvas | O   |
| `BalloonPop`   | Yükselen balonları patlatma; altın balon süre ekler       | `seconds`, `colors`, `onScore`          | Canvas | O   |
| `DiceRoll`     | Üç boyutlu yuvarlanan zarlar; sonuç dışarıdan verilebilir | `count`, `value`, `onRoll`              | CSS    | O   |
| `MazeRun`      | Her seferinde yeni kurulan labirent; ipucu yolu yanar     | `size`, `seed`, `onFinish`              | Canvas | O   |
| `SudokuPad`    | Notlu sudoku; biten satır dalgayla kutlanır               | `puzzle`, `level`, `onSolve`            | DOM    | B   |
| `AirHockey`    | Fizikli hava hokeyi; tek kişilik ya da karşılıklı         | `mode`, `goals`, `onEnd`                | Canvas | B   |

### 3D sahne

Bu kategoride yalnızca 5 bileşen var; en çok burada yer açık. Three.js gerektirenler
`ThreeHost` ile yazılır, CSS ile yapılabilenler `three`'siz kalır.

| Bileşen         | Ne yapar                                                        | Öne çıkan prop'lar                          | Teknik   | Boy |
| --------------- | --------------------------------------------------------------- | ------------------------------------------- | -------- | --- |
| `ProductStage`  | Döner sahnede ürün; renk ve açı düğmeleri, yumuşak gölge        | `children`, `colors`, `autoRotate`          | Three.js | B   |
| `ParticleMorph` | Bir biçimden ötekine akan binlerce parçacık                     | `shapes`, `count`, `colors`, `interval`     | Three.js | O   |
| `LowPolyIsland` | Günü ve mevsimi değişen küçük ada; çevrilebilir                 | `time`, `season`, `interactive`             | Three.js | B   |
| `TerrainFlight` | Tel kafes dağların üstünde bitmeyen uçuş                        | `color`, `peaks`, `speed`                   | Three.js | O   |
| `GalaxySpiral`  | Kolları ayarlanabilen, çevrilen gökada                          | `arms`, `stars`, `colors`                   | Three.js | O   |
| `SolarOrbit`    | Gezegenlere tıklayınca yaklaşan güneş sistemi                   | `value`, `speed`, `onValueChange`           | Three.js | B   |
| `PuzzleCube`    | Karışan ve kendini çözen renkli küp; yüzleri sürükleyerek döner | `size`, `autoSolve`, `onSolve`              | CSS      | B   |
| `BalloonText`   | Şişen, ipinden tutulan balon harfler                            | `text`, `color`, `gloss`                    | Three.js | B   |
| `GlassKnot`     | Arkasındaki yazıyı kıran cam düğüm                              | `text`, `tint`, `roughness`                 | Three.js | O   |
| `ClothBanner`   | Rüzgârda dalgalanan, imleçle itilen kumaş                       | `image`, `wind`, `stiffness`                | Three.js | O   |
| `VoxelGarden`   | Tıkladıkça blok eklenen küçük bahçe                             | `size`, `palette`, `value`, `onValueChange` | Three.js | B   |
| `RoomDiorama`   | Kesiti görünen küçük oda; eşyalara tıklayınca çalışır           | `time`, `items`, `onSelect`                 | CSS      | B   |
| `BookShelf3D`   | Kitabı raftan çekip kapağını gösteren kitaplık                  | `books`, `value`, `onValueChange`           | CSS      | O   |

## Hazır sayfa şablonları

Yeni bileşen değil, mevcutlarla kurulmuş sayfalar. Sitede tam ekran açılır, kodu kopyalanır.
Bileşenlerin birlikte nasıl durduğunu gösterir; eksik bir prop varsa burada ortaya çıkar.

| Şablon              | Kullanılacak bileşenler                                                        | Gereken yeni bileşen                     |
| ------------------- | ------------------------------------------------------------------------------ | ---------------------------------------- |
| Kişisel portfolyo   | `ParallaxText`, `ImageMenu`, `ExpandingGallery`, `ScrollYears`, `ShareFlower`  | `FooterReveal`                           |
| Ürün tanıtımı       | `FieldLines`, `ServiceCards`, `ScrollMaskText`, `NumberSpinner`, `MarqueeRows` | `PricingCards`, `FluidAccordion`         |
| Etkinlik ve bilet   | `Fireworks`, `CountdownTimer`, `TicketCard`, `RankList`                        | `TimelinePath`, `SeatMap`                |
| Kafe ya da restoran | `TeaCup`, `PolaroidCards`, `StampCards`, `AnalogClock`, `QrScanner`            | `OfficeMap`                              |
| Oyun salonu         | `SpinWheel`, `MemoryGame`, `FifteenPuzzle`, `TicTacToe`, `RankList`            | `SnakeGame`                              |
| Yapım aşamasında    | `Skyscrapers`, `CountdownTimer`, `WaveInput`                                   | `MailboxSignup`                          |
| Yılbaşı kartı       | `Snowfall`, `GoldDustText`, `LightBulbs`, `ScratchReveal`                      | `EnvelopeCard`                           |
| Yönetim paneli      | `SidebarTabs`, `CircularProgress`, `TodoList`, `StickyNotes`                   | `LineGlow`, `SparkCards`, `HeatCalendar` |

## Yeni bileşen kontrol listesi

**Dosyalar**

- [ ] `src/components/<grup>/<Ad>.tsx`; yaklaşık 450 satırı geçerse aynı klasörde bölünür
- [ ] `src/components/index.ts` içinde bileşen ve prop tipi export edilir
- [ ] `src/showcase/items/<slug>.tsx` katalog kaydı; varsayılanlar kodla aynı
- [ ] `npm run posters` ile galeri resmi

**Davranış**

- [ ] Prop verilmeden örnek içerikle çalışır ve 720x450 kutuda iki saniye içinde kendini gösterir
- [ ] 1200x340, 720x450, 375x260, 320x160 ve 300x560 kutularda taşmaz, boş kalmaz
- [ ] Prop değişince animasyon baştan başlamaz
- [ ] `paused` ve "hareketi azalt" açıkken tamamlanmış bir kare görünür, işlev sürer
- [ ] Ekran dışındayken ya da yapacak işi yokken kare istemez
- [ ] Aynı sayfada iki tane olunca birbirini etkilemez
- [ ] Sunucuda render edilir, hydration uyarısı vermez; render sırasında `window`, `Date` ve
      `Math.random()` yok

**Erişim**

- [ ] Dokunma ve klavyeyle de çalışır, odak çerçevesi görünür
- [ ] Dikey kaydırma sayfada kalır
- [ ] İçinde düğme, form ya da bağlantı varsa `defaultRole="group"`; etiketi ne olduğunu söyler
- [ ] Yazılar zeminde rahat okunur

**Kod**

- [ ] CSS sınıfları ve keyframe'ler `mxac-<slug>` ile başlar
- [ ] Yeni bağımlılık, dış font ve dış resim yok; çizimler özgün, marka ve karakter yok
- [ ] `npm run lint`, `npm run typecheck` ve `npm test` temiz

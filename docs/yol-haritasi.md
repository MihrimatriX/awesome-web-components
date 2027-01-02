# Yol haritası

0.4.0'dan sonra yapılabilecek işler. Yeni bileşen önerileri ayrı belgede:
[bileşen fikirleri](bilesen-fikirleri.md).

Biten işin kutusu işaretlenir. Boy, işin büyüklüğüdür: **K** tek oturumda biter, **O** birkaç
dosyaya dokunur, **B** parçalara bölünerek yapılır.

## Önerilen sıra

| Sıra | İş                                                                  | Boy | Neden bu sırada                                |
| ---- | ------------------------------------------------------------------- | --- | ---------------------------------------------- |
| 1    | [npm'e ilk yayın](#npme-ilk-yayın)                                  | K   | Sitedeki `npm install` komutu şu an çalışmıyor |
| 2    | [Safari, Firefox ve telefon](#safari-firefox-ve-telefon)            | O   | 180 bileşen yalnızca Chrome'da denendi         |
| 3    | [Eleme](#eleme)                                                     | K   | Zayıf bileşene emek harcamadan önce            |
| 4    | [Ağır bileşenleri hafifletme](#ağır-bileşenleri-hafifletme)         | O   | Kalacak bileşenler belli olunca                |
| 5    | [Görüntü karşılaştırma testi](#görüntü-karşılaştırma-testi)         | O   | Sonraki değişiklikleri güvenceye alır          |
| 6    | [Gerçek adresler](#gerçek-adresler) ve [iki dil](#site-iki-dilde)   | B   | Bulunmanın ve yabancı kullanıcının yolu        |
| 7    | [Kutunun dışına taşan bileşenler](#kutunun-dışına-taşan-bileşenler) | O   | Pencere, liste ve bildirim bunu bekliyor       |
| 8    | [İlk 12 bileşen](bilesen-fikirleri.md#önce-bunlar)                  | B   | En çok aranan, en eksik parçalar               |

Kalanlar araya girebilir; birbirini beklemez.

## Yayın ve paket

### npm'e ilk yayın

**Neden.** `awesome-web-components` npm'de yok: kayıt 404 dönüyor (2 Ocak 2027). README ve
site ise `npm install awesome-web-components` diyor. 0.x sürümlerinde bileşen kaldırmak
serbest olduğu için elemeyi beklemeye gerek yok.

- [ ] `LICENSE` dosyası ekle. `package.json` ISC diyor ama metin depoda yok; telif satırına
      yazılacak adı seç.
- [ ] [Kaynak haritası kararını](#paketi-küçültme) ver; paket üçte birine iniyor.
- [ ] `npm login`, sonra `npm publish`. `prepublishOnly` paketi kendisi derler.
- [ ] Boş bir Vite ve boş bir Next.js projesine kurup birer bileşen çalıştır.

**Bitti sayılır:** README'deki ilk örnek, yeni açılmış bir projede kopyala yapıştır ile çalışıyor.

### Paketi küçültme

**Neden.** Derlenen kod sıkıştırılmış 3,1 MB; bunun 2 MB'ı kaynak haritası.

| İçerik (tip tanımları hariç)          | Sıkıştırılmış |
| ------------------------------------- | ------------- |
| ESM + CJS + kaynak haritaları (bugün) | 3,1 MB        |
| ESM + CJS                             | 1,05 MB       |
| Yalnızca ESM                          | 0,86 MB       |

- [ ] `vite.lib.config.ts` içinde `sourcemap: false`. Kod zaten küçültülmeden yayınlanıyor,
      hata ayıklarken okunur kalır.
- [ ] CJS kalsın: kazancı az, eski araçlar için gerekli.
- [ ] CI'a boyut sınırı ekle; paket 1,5 MB'ı geçince uyarsın.

Bu, kullanıcının sitesini değil indirme süresini etkiler. Kullanılmayan bileşenler zaten
ağaçtan atılıyor.

### Değişiklik günlüğü ve otomatik yayın

- [ ] `CHANGELOG.md`; 0.4.0 ile başlasın. README'deki "0.2'den geçiş" bölümü oraya taşınsın.
- [ ] `v*` etiketi gönderilince yayınlayan bir iş akışı: lint, test, derleme, `npm publish`.
- [ ] npm'in "trusted publishing" özelliği: depoda gizli anahtar tutulmaz. İş akışında
      `id-token: write`, npm 11.5.1+ ve Node 22.14+ ister. Ayar, paketin npm sayfasında
      yapıldığı için ilk yayın elle yapılır.
- [ ] Etiketten GitHub Release notu.

### Tek bileşeni projeye kopyalama

**Neden.** Birçok kişi paket kurmak yerine kodu kendi projesine almak istiyor. shadcn aracı bunu
herhangi bir adresten yapabiliyor:

```bash
npx shadcn@latest add https://mihrimatrix.github.io/awesome-web-components/r/flip-cards.json
```

- [ ] Katalog kayıtlarından `registry.json` üreten bir betik: bileşenin dosyaları,
      `dependencies` (`three` gerekiyorsa) ve ortak çekirdek ayrı bir kayıt olarak
      `registryDependencies` içinde.
- [ ] `npx shadcn@latest build` çıktısı (`public/r/`) site derlemesinin parçası olsun.
- [ ] Bileşen sayfasındaki kod kutusuna ikinci sekme: "npm" ve "shadcn".
- [ ] Test: her kaydın import ettiği dosya kayıtta var mı.

**Bitti sayılır:** komut boş bir projede çalışıyor ve kopyalanan bileşen ek ayar istemiyor.

## Kalite

### Safari, Firefox ve telefon

**Neden.** Şimdiye kadar yalnızca Chrome kullanıldı. Aşağıdakiler tarayıcılar arasında en çok
fark eden özellikler; önce bunlara bakılmalı.

| Özellik                    | Bileşenler                                                                                               |
| -------------------------- | -------------------------------------------------------------------------------------------------------- |
| `backdrop-filter`          | `GlowGlassButtons`, `GlassFanCards`, `GlassNotices`, `GlassProfile3D`, `LoginForm`, `ShareFlower`        |
| SVG filtresi               | `AquaButton`, `GhostText`, `GooText`, `LiquidBlast`, `MagicLineImages`, `NeonBladeText`, `ScrollFlyover` |
| `mask-composite`           | `CircularProgress`, `GlassProfile3D`, `StampCards`                                                       |
| `background-clip: text`    | `BorderGlowTiles`, `FocusMenu`, `GradientStrokeText`, `LayeredText3D`, `SpotlightText`                   |
| `-webkit-text-stroke`      | `ImageMenu`, `ParallaxText`, `ScrollYears`, `StackedPaperCards`, `TicketCard`, `WavyLoadingText`         |
| CSS `mod()` ve `@property` | `NumberSpinner`                                                                                          |
| WebGL                      | `ChillLion`, `RacingLines`                                                                               |

- [ ] Playwright ile 180 bileşeni `?view=<slug>` adresinden Chromium, Firefox ve WebKit'te aç:
      konsol hatası, boş kare, taşma.
- [ ] Aynı tur telefon boyutunda ve dokunmayla.
- [ ] Çıkan görüntüleri yan yana koyan bir sayfa; farkı göz bulur.
- [ ] Gerçek iPhone ve Android'de elle: kaydırma takılıyor mu, ısınma, sanal klavye.
      Playwright'ın WebKit'i Safari'ye yakındır ama aynısı değildir.
- [ ] README'deki tarayıcı sürümlerini sonuca göre düzelt.

**Bitti sayılır:** her bileşen üç motorda açılıyor; bilinen farklar README'de yazıyor.

### Ağır bileşenleri hafifletme

Ana iş parçacığının dolu olduğu süre; 900x420 kutu, masaüstü Chrome, saniyede yaklaşık 165
kare. 60 Hz ekranda daha düşük olur, zayıf telefonda daha yüksek. Tek ölçümdür, sıralama
olarak okunmalı. Son sütun ölçüm değil tahmindir; işe profil çıkararak başla.

| Bileşen              | Yük | Betik payı | Önce bakılacak yer                 |
| -------------------- | --- | ---------- | ---------------------------------- |
| `ParallaxScene`      | %77 | %5         | Katmanların çizimi                 |
| `RainScreen`         | %61 | %33        | Damlaların hesabı ve tuvale çizimi |
| `Campfire`           | %59 | %2         | Alevlerdeki gölge ve bulanıklık    |
| `LayeredText3D`      | %52 | %1         | Üst üste binen katman sayısı       |
| `ScrollCurve`        | %44 | %15        | Her karede yenilenen eğri          |
| `WalkingMan`         | %39 | %1         | Ayrı ayrı canlanan SVG parçaları   |
| `CatchMe`            | %38 | %2         | Sürekli oynayan CSS                |
| `ColorRainLines`     | %37 | %15        | Çizgi sayısı                       |
| `WavyLoadingText`    | %37 | %1         | Yansıma ve parlama                 |
| `HoneycombGrid`      | %36 | %26        | Hücrelerin hesabı                  |
| `AquaButton`         | %36 | %1         | SVG filtresi                       |
| `GradientStrokeText` | %35 | %3         | Konturun yeniden boyanması         |
| `ScrollMaskText`     | %35 | %7         | SVG maskesi                        |

- [ ] Hedef: bu düzende %30'un altı. Üsttekilerden başla.
- [ ] CSS olanlarda yalnızca `transform` ve `opacity` canlansın; bulanık gölge önceden
      çizilmiş katman olsun.
- [ ] Canvas olanlarda hareketsiz zemin ayrı bir tuvale bir kez çizilsin.
- [ ] Ekran kartı yükü bu tabloda yok; `backdrop-filter` ve büyük bulanıklık kullananlar
      ayrıca ölçülsün.
- [ ] Ölçüm betiği `scripts/` altına alınsın; CI'da değil, elle çalıştırılsın (`npm run load`).

### Görüntü karşılaştırma testi

**Neden.** Ortak çekirdekteki bir satır 180 bileşeni birden etkiliyor. Bugünkü testler kodun
çalıştığını görür, görünüşün bozulduğunu görmez.

- [ ] Playwright `toHaveScreenshot`, kutu başına bir kare; 720x450 ve 375x260.
- [ ] Görüntü her seferinde aynı çıkmalı: sayfa açılmadan `Math.random` sabit tohumlu bir
      üreteçle, saat sabit bir anla değiştirilir, bileşen belli bir karede durdurulur. 51
      bileşen rastgele sayı kullanıyor.
- [ ] Referans resimler yalnızca CI'daki Linux'ta üretilsin; yazı tipleri işletim sistemine
      göre değişiyor.
- [ ] Çekirdeğe dokunan PR'da hepsi, bileşene dokunan PR'da yalnızca o bileşen çalışsın.

### Erişilebilirlik denetimi

- [ ] axe ile 180 sayfa; kontrast ve etiket hataları.
- [ ] Etkileşimli bileşenleri yalnızca klavyeyle kullanma: odak görünüyor mu, tuzak var mı.
- [ ] NVDA ve VoiceOver ile form, menü ve oyunlar.
- [ ] `forced-colors` (Windows yüksek karşıtlık) açıkken düğme ve formlar.
- [ ] %200 yakınlaştırmada site ve yazı ağırlıklı bileşenler.

### Eleme

**Neden.** Az ama iyi bileşen, çok ve tekrar eden bileşenden daha değerli görünür. Karar göz
işi; aşağıdakiler birbirine en yakın duranlar, bakmaya buradan başlanabilir.

| Grup                | Bileşenler                                                      |
| ------------------- | --------------------------------------------------------------- |
| Noktalı döngüler    | `DotSpiral`, `DottedRings`, `SquareVortex`, `WavyRings`         |
| Renkli çizgiler     | `LinesBeLining`, `RainbowLinesOfStraightness`, `ColorRainLines` |
| İmleçli parçacıklar | `ParticleAttraction`, `GravityParticles`, `MagicDots`           |
| Işıkla beliren yazı | `SpotlightText`, `FocusText`, `LetterGlow`                      |
| Resim slider'ları   | `ImageSlider`, `SplitSlider`, `CircleSlider`                    |
| Halka yükleyiciler  | `HaloSpinner`, `NeonLoader`                                     |
| Hizmet kartları     | `ServiceCards`, `RoundOutCards`, `FlipCards`                    |

- [ ] Her bileşene üç karardan biri: kalsın, iyileşsin, çıksın.
- [ ] Çıkanlar `CHANGELOG`'a yerine ne kullanılacağıyla yazılır.
- [ ] İyileşecekler için ayrı ayrı issue.

### Çekirdek temizliği

- [ ] Renk okuma tek yere: `parseColor` 13, `readColor` 6, `toRgb` 3 dosyada ayrı ayrı yazılmış.
      `core/color.ts` olsun.
- [ ] `CanvasHost` duraklatılmışken prop değişince kendisi yeniden çizsin. Bugün 26 dosya aynı
      `repaint` çözümünü kendi içinde taşıyor.
- [ ] İlk 18 bileşenin stilleri hâlâ ortak dosyada (`core/styles.ts`); yenilerdeki gibi kendi
      yanlarına taşınsın. Kullanılmayan stil sayfaya girmez.

### Kutunun dışına taşan bileşenler

**Neden.** Her bileşen `contain: paint` olan bir kutuda yaşıyor ve dışına çizemiyor. Pencere,
açılır liste, ipucu ve bildirim için bir çıkış gerekiyor.

Tarayıcının üst katmanı (`<dialog>` ve `popover`) bu sınırın dışında. Chrome'da denendi:
kutunun içindeki bir `popover` dışarıda çiziliyor, tıklanabiliyor ve `cqw` birimini hâlâ
kutudan alıyor. Kütüphanenin stilleri de geçerli kalıyor, çünkü eleman kutunun içinde duruyor.

- [ ] `core/Overlay.tsx`: açma kapama, Esc, dışına tıklama, odağı geri verme.
- [ ] Konumlama: hedefe göre yer, sığmayınca karşı tarafa geçme. Küçük bir JS hesabı yeterli.
- [ ] Ölçü kararı: içerik `cqw` değil `rem` ile boyutlansın; küçük bir düğmenin penceresi küçük
      kalmasın.
- [ ] Galeri kartında ve resim çekiminde pencere kutunun içinde açılsın, yoksa karttan taşar.
- [ ] Kutu ekrandan çıkınca animasyonu durduran kural üst katmandakini durdurmasın.

## Demo sitesi

### Gerçek adresler

**Neden.** Bütün bileşenler tek sayfada, `#flip-cards` gibi adreslerde. Arama motorları `#`
sonrasını ayrı sayfa saymaz, paylaşılan her bağlantı aynı resmi gösterir; site haritasında da
tek adres var.

- [ ] Derleme her bileşen için bir HTML yazsın: `dist/flip-cards/index.html`. Başlık, açıklama,
      `canonical` ve paylaşım resmi katalogdan gelir. GitHub Pages'te sunucu gerekmez.
- [ ] Sayfanın metni (açıklama, prop tablosu, kod) HTML'de hazır olsun; canlı kısım sonra gelsin.
- [ ] `sitemap.xml` 180 adresi ve kategorileri içersin.
- [ ] Paylaşım resmi galeri resminden üretilsin; WebP'yi her uygulama göstermediği için JPEG.
- [ ] Eski `#slug` bağlantıları yeni adrese yönlensin.

**Bitti sayılır:** JavaScript kapalıyken bileşen sayfasında başlık, açıklama ve kod görünüyor;
bağlantı paylaşılınca o bileşenin resmi çıkıyor.

### Site iki dilde

**Neden.** npm'den gelenlerin çoğu Türkçe bilmiyor. Bileşenlerin içindeki metinler, prop
açıklamaları (TSDoc) ve kod zaten İngilizce; yalnızca site ve README Türkçe.

- [ ] Katalog metinleri iki dilli olsun: açıklama, ipucu ve prop açıklamaları. 180 kayıt; toplam
      7.200 satırlık katalogda en büyük iş bu.
- [ ] Adresler: `/flip-cards/` İngilizce, `/tr/flip-cards/` Türkçe; `hreflang` ile birbirine bağlı.
      İlk girişte tarayıcı diline göre öneri, zorla yönlendirme yok.
- [ ] `README.md` İngilizce, `README.tr.md` Türkçe. npm sayfası `README.md`'yi gösterir.
- [ ] Test: her kayıtta iki dil de dolu.

[Gerçek adreslerle](#gerçek-adresler) birlikte yapılmalı; yoksa adresler iki kez değişir.

### Paylaşılabilir ayarlar

- [ ] Değişen prop'lar adrese yazılsın: `/flip-cards/?backdrop=%23102030&autoPlay=false`.
- [ ] Yalnızca katalogda denetimi olan prop'lar okunsun; değerler sınırlar içine çekilsin.
- [ ] "Bağlantıyı kopyala" düğmesi, geri tuşunu doldurmayan adres güncellemesi.
- [ ] Aynı ayarlar tam pencere görünümünde de geçerli olsun.

### Kaynak kodu ve deneme ortamı

- [ ] Kod kutusunda "Kaynak" sekmesi: bileşenin dosyaları, renklendirilmiş, yalnızca sekme
      açılınca yüklenir.
- [ ] GitHub'daki dosyaya bağlantı.
- [ ] "StackBlitz'de aç": ayarlanmış kod, küçük bir Vite projesi içinde. [npm'e ilk yayını](#npme-ilk-yayın)
      bekler.

### Hazır renk takımları

- [ ] 6–8 takım: gece, pastel, neon, toprak, tek renk, yüksek karşıtlık.
- [ ] Katalogda renklerin rolü belli olsun (zemin, vurgu, yazı), takım doğru yere dağılsın.
- [ ] Takım uygulanınca yazı okunmuyorsa renk kendini düzeltsin; `readableOn` bunu yapıyor.
- [ ] "Karıştır" düğmesi: rastgele ama uyumlu renkler.

### Galeri

- [ ] Türe göre süzme: CSS, SVG, Canvas, DOM, Three.js. Veri katalogda hazır.
- [ ] "Yeni" etiketi: katalog kaydına eklendiği sürüm yazılır.
- [ ] Favoriler; tarayıcıda saklanır, sunucu gerekmez.
- [ ] Yan yana karşılaştırma: iki bileşeni aynı kutuda görmek.
- [ ] Katalog metinlerini parçalara ayırma. İlk yüklenen dosya 531 kB (sıkıştırılmış 165 kB) ve
      bütün bileşenlerin prop açıklamalarını taşıyor; kart için başlık ve kategori yeterli.
- [ ] `og.png` yenilensin: eski sade tasarım duruyor, galeriyi göstermiyor.
- [ ] [Hazır sayfa şablonları](bilesen-fikirleri.md#hazır-sayfa-şablonları) için ayrı bir raf.

## Topluluk

- [ ] `CONTRIBUTING.md`: kurulum, dosya yerleri ve
      [kontrol listesi](bilesen-fikirleri.md#yeni-bileşen-kontrol-listesi).
- [ ] Issue şablonları: hata (bileşen, tarayıcı, kutu boyutu) ve bileşen önerisi.
- [ ] `npm run new -- flip-cards kart`: bileşen dosyasını, katalog kaydını ve export satırını
      açan betik.
- [ ] Depo açıklaması, konu etiketleri ve README'nin başına kısa bir hareketli görüntü.

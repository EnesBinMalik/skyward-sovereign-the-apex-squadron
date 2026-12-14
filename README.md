<div align="center">

# SKYWARD SOVEREIGN: THE APEX SQUADRON

**3D Kokpit Savaş Uçağı Simülasyonu ve Filo Komutanlığı**

Tarayıcıda, eklenti kurmadan çalışan; aerodinamik fiziği, tam tıklanabilir 3D kokpiti, radar/kilit/karşı tedbir zincirini ve 15 görevlik kariyer kampanyasını tek bir React uygulamasında birleştiren uçuş muharebe simülasyonu.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=0b1016)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-r187-000000?style=for-the-badge&logo=three.js&logoColor=white)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![WebGL 2](https://img.shields.io/badge/WebGL_2-0-990000?style=for-the-badge&logo=webgl&logoColor=white)](https://www.khronos.org/webgl/)
[![Build](https://img.shields.io/badge/build-passing-16A34A?style=for-the-badge&logo=githubactions&logoColor=white)](#-doğrulama-ve-kalite)
[![License](https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge)](LICENSE)

<p align="center">
  <img src="docs/ekran-1-kokpit-harekat.png" alt="SKYWARD SOVEREIGN — 3D kokpit, HUD ve radar ekranları" width="100%" />
</p>

<p align="center"><em>Gerçek uygulamadan alınmış kare: Toros harekat sahasında 3D kokpit, HUD tırmanma merdiveni, radar ve motor telemetrisi.</em></p>

</div>

> **Sürüm:** 1.0.0 · **Yapımcı, Baş Mimar, Yönetmen ve Tek Sahip:** Enes Öztürk (E-Studios)
>
> Bu depo; oynanabilir, tamamlanmış bir kampanya ve kararlı bir 3D motor içerir. Tüm uçak, kokpit, silah, arazi ve ses varlıkları kodla üretilir; harici 3D model veya ses dosyası kullanılmaz.

---

## 🎯 Proje Özeti

**SKYWARD SOVEREIGN: THE APEX SQUADRON**, bir tarayıcı sekmesinde açılan ve doğrudan uçulabilen bir savaş uçağı simülasyonudur. Oyuncu; hangarda uçak ve mühimmat seçer, harekat bölgesini belirler, briefing'i okur ve tek bir tuşla kokpite geçer. Uçuş sırasında aerodinamik model her karede çalışır; kaldırma, sürüklenme, itki, yakıt tüketimi, stall ve G yükü gerçek zamanlı olarak hesaplanır.

Simülasyonun merkezinde `FlightViewport3D` bileşeni bulunur. Bu bileşen React içinde bir WebGL sahnesi kurar; sahne yönetimi, fizik adımı, radar taraması, mermi güdümü, yapay zekâ ve ses üretimi React render döngüsünden bağımsız, tek bir `requestAnimationFrame` döngüsünde ilerler. Böylece ağır 3D iş yükü React'in yeniden çizimlerinden ayrıştırılır ve menüler akıcı kalır.

Kariyer ilerlemesi `.enessky` adlı imzalı bir kayıt biçiminde tutulur. Pilot adı, rütbe, kredi, hava/yer zaferleri, uçak bakım durumları, görev notları ve HOTAS ayarları bu dosyada şifrelenmiş ve bütünlük özetiyle korunmuş olarak saklanır. Kayıt hem `localStorage` üzerinde otomatik tutulur hem de dosya olarak dışa/içe aktarılabilir.

### Neden teknik olarak dikkat çekici?

- **Tek kod tabanı, üç katman:** React arayüzü + Three.js sahnesi + saf TypeScript simülasyon çekirdeği. Oyun mantığı DOM'dan tamamen ayrıdır ve test edilebilir sınıflar hâlinde yaşar.
- **Deterministik arazi:** Fizik, yapay zekâ ve 3D arazi geometrisi aynı `terrainHeightAt(x, z, region)` fonksiyonunu kullanır. Uçak, arazinin içinden geçemez; yapay zekâ da aynı yükseklik verisine göre yerden kaçınır.
- **Gerçek prosedürler:** Katapult kalkışı, yakalama kancası (tailhook) ile gemiye iniş, BVR/HMCS kilit modları, chaff/flare ile füze aldatma ve RWR tehdit değerlendirmesi ayrı ayrı uygulanmıştır.
- **Sıfır harici varlık:** Kanat, gövde, kanopi, iniş takımı, hangar, uçak gemisi, SAM, gemi ve baraj modelleri `AircraftModels3D.ts` içinde prosedürel olarak inşa edilir.

---

## ✨ Öne Çıkan Özellikler

| Alan | Uygulama |
| --- | --- |
| **Uçuş modeli** | İrtifaya bağlı hava yoğunluğu, Mach/ses hızı, AoA, stall, transonik dalga sürüklenmesi, itki kaybı, yakıt kütlesi |
| **Kokpit** | Tam tıklanabilir 3D kokpit; 7 fiziksel şalter, 3 ayrı MFD (radar, taktik harita, sistem telemetrisi) |
| **HUD** | Tırmanma merdiveni, Mach/G/AoA, radar altimetre, varyometre, kilit kutusu ve kilit ilerlemesi |
| **Filo** | 3 uçak (E-16 Viper, E-15 Strike Eagle, E-22 Sovereign Raptor), her biri farklı kütle, itki, radar ve stealth değerleriyle |
| **Mühimmat** | IR-9X, BVR-120, LGB-38, 1400 L yakıt tankı, 20 mm top; kütle ve sürüklenme endeksi fizik motoruna işler |
| **Kampanya** | 5 harekat bölgesi, 15 görev, artan as yeteneği (0.30 → 1.00), görev sonu notlandırma ve kredi ekonomisi |
| **Radar & karşı tedbir** | BVR (32°), HMCS (18°, bakış yönü), yer taarruzu (26°) modları; RWR tehlike durumu; chaff/flare olasılıklı aldatma |
| **Ses** | Web Audio API ile prosedürel türbin, afterburner, sonik patlama, top, füze, RWR tonları ve dinamik müzik katmanları |
| **Hava durumu** | 5 bölgeye özel sis/ışık paleti; gece fırtınasında şimşek aydınlatması ve türbülans kuvveti |
| **Kariyer** | Rütbe sistemi, uçak bakımı, görev rekorları, `.enessky` şifreli kayıt, içe/dışa aktarma |
| **Girdi** | Klavye, fare lövyesi, Web Gamepad/HOTAS eksen eşlemesi, ölü bölge ve hassasiyet ayarları |
| **Arayüz** | React 19 + Tailwind CSS 4; hangar, mühimmat, görev seçimi, ayarlar ve debrief ekranları |

---

## 📸 Ekran Görüntüleri

Aşağıdaki kare, **Anadolu-Kartal Hangarı ve Mühimmat Yönetimi** ekranından alınmıştır. Sol sütunda filo envanteri ve bakım durumu, sağ sütunda 6 pilonun mühimmat yüklemesi, alt bölümde ise mühimmat teknolojisi geliştirme kartları yer alır.

<p align="center">
  <img src="docs/ekran-2-hangar-yukleme.png" alt="SKYWARD SOVEREIGN — Hangar, filo envanteri ve mühimmat yükleme ekranı" width="100%" />
</p>

<p align="center"><em>2000 × 1250 px · Uygulamanın kendi arayüzünden, tarayıcıda 1.25 cihaz piksel oranıyla alınmıştır.</em></p>

Sayfanın başındaki kokpit karesi ile bu hangar karesi, oyunun iki farklı katmanını gösterir: **uçuş içi gerçek zamanlı 3D simülasyon** ve **uçuş öncesi stratejik hazırlık arayüzü**.

---

## 🧭 Başlıklar

- [Proje Özeti](#-proje-özeti)
- [Öne Çıkan Özellikler](#-öne-çıkan-özellikler)
- [Ekran Görüntüleri](#-ekran-görüntüleri)
- [Oynanış Döngüsü](#-oynanış-döngüsü)
- [Uçak Filosu](#-uçak-filosu)
- [Mühimmat ve Silah Sistemleri](#-mühimmat-ve-silah-sistemleri)
- [Harekat Bölgeleri ve Görevler](#-harekat-bölgeleri-ve-görevler)
- [Aerodinamik Fizik Motoru](#-aerodinamik-fizik-motoru)
- [Radar, Kilit ve Karşı Tedbirler](#-radar-kilit-ve-karşı-tedbirler)
- [3D Kokpit ve HUD](#-3d-kokpit-ve-hud)
- [Ses ve Hava Durumu Motoru](#-ses-ve-hava-durumu-motoru)
- [Kariyer, Rütbe ve Kayıt Sistemi](#-kariyer-rütbe-ve-kayıt-sistemi)
- [Mimari ve Proje Yapısı](#-mimari-ve-proje-yapısı)
- [Kurulum ve Geliştirme](#-kurulum-ve-geliştirme)
- [Kontroller](#-kontroller)
- [Doğrulama ve Kalite](#-doğrulama-ve-kalite)
- [Yol Haritası](#-yol-haritası)
- [Geliştirici ve Lisans](#-geliştirici-ve-lisans)

---

## 🕹️ Oynanış Döngüsü

```
Hangar Menüsü
   │  uçak seç · bakım yap · mühimmat yükle · ayarları düzenle
   ▼
Görev Seçimi (5 bölge / 15 görev)
   │  briefing · önerilen uçak · hedef özeti
   ▼
Uçuş (3D kokpit veya dış takip)
   │  kalkış · rota · radar kilidi · füze/top · karşı tedbir · iniş
   ▼
Debrief
   │  skor · not (S/A/B/C) · kredi · XP · hasar
   ▼
Kariyer Kaydı (.enessky)  ──►  yeni rütbe / yeni uçak / yeni mühimmat
```

| Aşama | Oyuncudan beklenen | Sistemin yaptığı |
| --- | --- | --- |
| Hangar | Görev profiline uygun uçak ve pilon yüklemesi | Kütle/sürüklenme endeksini fizik motoruna aktarır |
| Briefing | Rota, tehdit ve yakıt planı | Bölge hava durumunu, düşman sayısını ve as yeteneğini kurar |
| Uçuş | Kalkış, seyir, angajman, iniş | Fizik adımı, radar taraması, güdüm, AI ve ses sentezi |
| Debrief | Sonucu değerlendirme | Skor, not, kredi, XP ve bakım aşınmasını kaydeder |

---

## ✈️ Uçak Filosu

Üç uçak da aynı fizik çekirdeğini kullanır; farkları yalnızca görsel model değil, doğrudan kütle, itki, kanat alanı, radar menzili ve stealth katsayısıdır.

| Uçak | Rol | Boş Kütle | İç Yakıt | Kanat Alanı | Askeri / AB İtki | Maks Mach | Maks G | Radar | Pilon | Stealth | Kilit |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **E-16 Viper** | Çok rollü çevik avcı | 8.570 kg | 3.200 kg | 27,87 m² | 79 / 129 kN | 2,05 | 9,0 G | 75 km | 6 | 1,00 | Ücretsiz |
| **E-15 Strike Eagle** | Ağır çift motorlu taarruz/önleme | 14.300 kg | 5.900 kg | 56,50 m² | 158 / 258 kN | 2,55 | 9,0 G | 110 km | 8 | 1,15 | 1.400 CR |
| **E-22 Sovereign Raptor** | 5. nesil hayalet hava üstünlük | 19.700 kg | 8.200 kg | 78,04 m² | 232 / 312 kN | 2,35 | 10,5 G | 140 km | 6 | 0,24 | 3.200 CR |

**Tasarım notları**

- **Stealth katsayısı** 1,00 "normal" kabul edilir. E-22'nin 0,24 değeri, düşman radar kilit hızını ve SAM angajman hızını belirgin biçimde düşürür; E-15'in 1,15 değeri ise daha büyük gövde nedeniyle daha kolay tespit edilmesi anlamına gelir.
- **İtiş vektörü (TVC)** yalnızca E-22'de açıktır. Kritik hücum açısını 19°'den 26°'ye taşır ve dönüş oranlarına `+0,42` kontrol otoritesi bonusu ekler.
- **Çift motor**, yakıt tüketim katsayısını 1,05'ten 1,85'e çıkarır; buna karşılık E-15 ve E-22 toplam itkide ve tırmanma performansında belirgin avantaj sağlar.
- Uçaklar kariyer kredisiyle açılır. Satın alma, `aircraftStates` içindeki `unlocked` alanını kalıcı olarak `true` yapar.

---

## 🚀 Mühimmat ve Silah Sistemleri

Her pilon bağımsız yüklenir. Mühimmatın kütlesi uçağın toplam kütlesine, sürüklenme endeksi ise toplam sürüklenmeye eklenir; ateşlenen her füze/bomba `removeWeaponMass()` ile bu değerleri geri düşürür.

| Mühimmat | Kategori | Kütle | Sürüklenme Endeksi | Menzil | Hasar | Açma Bedeli |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **IR-9X** — Kısa Menzil Isı Güdümlü | `AA_IR` | 85 kg | 0,0022 | 18 km | 65 | Ücretsiz |
| **BVR-120** — Aktif Radar Füzesi | `AA_BVR` | 152 kg | 0,0032 | 65 km | 85 | 600 CR |
| **LGB-38** — Lazer Güdümlü Akıllı Bomba | `AG_SMART` | 230 kg | 0,0045 | 14 km | 140 | 450 CR |
| **1400 L Ek Yakıt Tankı** | `FUEL` | 480 kg | 0,0055 | — | — | 300 CR |
| **20 mm Döner Namlu** | `CANNON` | — | — | 2 km | 14 / mermi | Ücretsiz |

**Silah sistemi davranışı**

- **Top:** Atış başına 2 mermi harcar; E-16'da 510, E-15'te 650, E-22'de 480 mermi taşınır.
- **Güdüm profilleri:** `IR` (ısı arayıcı), `RADAR` (aktif radar), `LASER` (lazer işaretli yer hedefi) ve `BALLISTIC` (top mermisi). Füzeler hedefe oransal yaklaşımla yönelir; lazer bombaları yer hedeflerine süzülür.
- **Splash hasarı:** LGB-38 yer hedeflerinin yakınında patlayarak çevre birimlere de hasar verir.
- **Karşı tedbir etkileşimi:** Radar güdümlü füzeler chaff ile, IR güdümlü füzeler flare ile aldatılabilir. Olasılıklar mesafeye bağlıdır (aşağıda).
- **Yakıt tankı:** 1.400 kg ilave JP-8 sağlar; boşaltıldığında sürüklenme ve kütle azalır, menzil artar.

---

## 🗺️ Harekat Bölgeleri ve Görevler

### Bölgeler

| # | Bölge | Karakter | Hava Durumu | Arazi Paleti |
| ---: | --- | --- | --- | --- |
| 1 | **Toros ve Aladağlar Hava Sahası** | Eğitim, alçak irtifa vadi uçuşu, sınır devriyesi | `DAWN_CLEAR` | `TOROS` |
| 2 | **Akdeniz Açık Deniz ve Uçak Gemisi Filosu** | Katapult kalkışı, deniz savunması, güverte inişi | `MARITIME_HAZE` | `MEDITERRANEAN` |
| 3 | **Sisli Kanyon ve Baraj Geçidi** | Süpersonik vadi sızması, SAM baskılama, baraj taarruzu | `CANYON_FOG` | `CANYON` |
| 4 | **Gece Fırtınası ve Bulut Üstü Cephesi** | Şimşek, türbülans, gece görüş önleme | `NIGHT_THUNDERSTORM` | `NIGHT_FRONT` |
| 5 | **Kuzey Zirve Hava Üssü** | Büyük final: seçkin filo ve uçan komuta kalesi | `ARCTIC_TWILIGHT` | `NORTH_PEAK` |

### Görevler

| Kod | Görev | Hedef Özeti | Hava Tehdidi | Yer Tehdidi | Önerilen |
| --- | --- | --- | ---: | ---: | --- |
| `OP-01` | Akademi Sınavı: Alçak İrtifa Geçidi | Pistten kalkış + 5 vadi rota noktası | — | — | E-16 |
| `OP-02` | Sınır İhlali: İlk Temas | 2 düşman avcı uçağı | 2 | — | E-16 |
| `OP-03` | Aladağlar Zirve Kalkanı | 3 avcı + 2 SAM bataryası | 3 | 2 SAM | E-16 |
| `OP-04` | Mavi Vatan: Güverte İnişi ve Kalkışı | Katapult + 2 deniz rotası + tailhook inişi | 1 | — | E-16 |
| `OP-05` | Akdeniz Konvoy Taarruzu | 3 gemi + 2 avcı | 2 | 3 gemi | E-15 |
| `OP-06` | Filo Hava Şemsiyesi | 2 bombardıman + 3 eskort + 2 gemi | 5 | 2 gemi | E-15 |
| `OP-07` | Hayalet Süzülüş: Kanyon Koridoru | 4 kanyon noktası + 2 devriye avcısı | 2 | — | E-16 |
| `OP-08` | SEAD: Kanyon Hava Savunma Çöküşü | 4 SAM bataryası + 2 koruma avcısı | 2 | 4 SAM | E-15 |
| `OP-09` | Kızıl Baraj Hassas Taarruzu | 3 baraj hedefi + 2 SAM + 3 avcı | 3 | 5 | E-15 |
| `OP-10` | Yıldırım Hattı: Gece Devriyesi | Fırtınada 3 düşman avcısı | 3 | 1 SAM | E-15 |
| `OP-11` | Bulut Üstü Ağır Bombardıman Önleme | 4 bombardıman + 3 eskort | 7 | — | E-22 |
| `OP-12` | Fırtınanın Kalbinde İt Dalaşı | 5 düşman as avcısı | 5 | 2 SAM | E-22 |
| `OP-13` | Kuzey Duvarını Yarma | 4 SAM bataryası + 4 avcı | 4 | 4 SAM | E-22 |
| `OP-14` | Seçkin Filo: Gölge Kanat | 6 seçkin düşman as uçağı | 6 | — | E-22 |
| `OP-15` | Büyük Final: Demir Kartal Komuta Kalesi | Uçan komuta kalesi + tüm eskortlar | 6 | 2 SAM | E-22 |

**Kampanya eğrisi:** As yeteneği `OP-01`'de 0,30 iken `OP-14`'te 0,95'e, finalde 1,00'a çıkar. Bu değer; düşman dönüş oranını, füze ateşleme sıklığını ve SAM kilit hızını doğrudan etkiler. `OP-04` ve `OP-05` katapult/tailhook prosedürlerini, `OP-09` baraj düğümlerini, `OP-11` bombardıman önlemesini, `OP-15` ise uçan kale (fortress) hedefini devreye alır.

---

## 🧮 Aerodinamik Fizik Motoru

`Aerodynamics_Physics.ts` içindeki model, her karede aşağıdaki zinciri işletir. Tüm denklemler SI birimleriyle çalışır; hız kullanıcıya knot ve Mach olarak sunulur.

### 1. Atmosfer

```
T(h) = max(216.65, 288.15 − 0.0065 · h)          [K]
a(h) = √(1.4 · 287.05 · T(h))                    [m/s]
ρ(h) = 1.225 · e^(−h / 8500)                     [kg/m³]
```

Ses hızı troposferde sıcaklığa, hava yoğunluğu ise 8.500 m ölçek yüksekliğine bağlıdır. İrtifa arttıkça itki `(ρ/ρ₀)^0.62` ile azalır.

### 2. Hücum açısı, kaldırma ve sürüklenme

```
q       = ½ · ρ · V²
α       = atan2(−v_up, |v_forward|)
C_L     = 0.14 + 4.85·α + 0.48·flap        (stall yoksa)
C_L     = C_L(α_krit) · max(0.28, 1 − 0.72·(α−α_krit)/18)   (stall)
L       = q · S · C_L
C_D     = C_D0 + C_Dcihaz + C_Ddalga + 0.072·C_L² + 0.25·stall
D       = q · S · C_D
```

- `C_L` değeri `[−1.4, 2.15]` aralığına kıstırılır.
- Stall eşiği normal uçaklarda **19°**, itiş vektörlü E-22'de **26°**'dir.
- `C_D0`: E-22 için 0,017; diğerleri için 0,021.
- Cihaz sürüklenmesi: iniş takımı `+0,026`, flap `+0,038`, hava freni `+0,068`, pilon yükü `Σ dragIndex`.
- Transonik dalga sürüklenmesi: `0.036 · e^(−(M−1.03)²/0.028)`, M > 1,05 için ayrıca `+0,012`; M = 0,92–1,14 aralığında buhar konisi görselleştirilir.

### 3. İtki ve yakıt

```
T = T_spec · spool · (ρ/ρ₀)^0.62 · (1 + min(0.28, 0.14·M))
yakıt akışı = base · (AB ? 3.8 : 0.25 + 0.85·gaz) · max(0.45, ρ/ρ₀)
```

- `base` tek motor için 1,05; çift motor için 1,85 kg/s.
- Gaz kolu %85'i aştığında askeri itki ile afterburner itkisi arasında doğrusal geçiş yapılır.
- Toplam kütle her karede `boş kütle + yakıt + mühimmat` olarak yeniden hesaplanır.

### 4. Kontrol otoritesi ve G yükü

```
otorite = clamp(q / 9500, 0.12, 1.35) · pilotVerimi
G_anlık = ((L + T + D) · û) / (m · g) + 0.35 · (ω_pitch · V) / g
```

- `pilotVerimi`, G-LOC siyah kararması 0,72'yi aştığında 0,22'ye düşer.
- 6,2 G üzerinde G-LOC birikimi başlar; −2 G altında kırmızı kararma (red-out) tetiklenir.
- Maksimum dönüş oranları: E-16 pitch 1,42; E-22 1,55; E-15 1,24 rad/s (otorite ve TVC bonusuyla ölçeklenir).

### 5. Yer ve gemi teması

- Arazi yüksekliği `terrainHeightAt()` ile hesaplanır; iniş takımı açıkken yerden 2,6 m, kapalıyken 1,1 m klerens uygulanır.
- 12 m/s'den sert temas hâlinde gövde hasarı alınır; 22 m/s üzeri ve takım kapalıysa hasar artar.
- Uçak gemisi güvertesi ayrı bir yüzey olarak modellenir: güverte üzerinde kalma, tel kancası (tailhook) yakalama, `exp(−3.4·dt)` ile frenleme ve %80 gaz üzerinde katapult bırakışı uygulanır.
- Dünya sahnesi 35 km × 35 km'dir (±17.500 m); sınırda yumuşak geri dönüş uygulanır ve tavan 16.500 m'dir.

---

## 📡 Radar, Kilit ve Karşı Tedbirler

### Radar modları

| Mod | Kilit konisi | Menzil | Kilit hızı | Kullanım |
| --- | ---: | ---: | ---: | --- |
| `BVR` | Burun ekseninden 32° | Uçağın radar menzili | 0,95 / s | Görüş ötesi angajman |
| `DOGFIGHT_HMCS` | Bakış yönünden 18° | 20 km | 1,65 / s | Kask vizörüyle hızlı kilit |
| `AIR_TO_GROUND` | Burun ekseninden 26° | 24 km | 0,95 / s | Yer hedefleri |

- Kilit ilerlemesi 0,92'yi geçtiğinde kilit tonu etkinleşir ve HUD hedef kutusu dolar.
- `Tab` hedef değiştirir, `M` radar modunu döndürür, `Y`/`1` silah istasyonunu değiştirir.
- RWR üç durum bildirir: `SEARCH`, `LOCK`, `MISSILE_LAUNCH`. Tehdit yönü ve mesafesi HUD'da işaretlenir.

### Karşı tedbirler

| Tedbir | Kullanım | Etki |
| --- | --- | --- |
| **Chaff** | `X` | Radar güdümlü füzeleri saptırır; 1,8 km altında %68 aldatma olasılığı |
| **Flare** | `C` | IR güdümlü füzeleri saptırır; 1,5 km altında %78 aldatma olasılığı |

Chaff ve flare stokları uçağa göre değişir (E-16: 30/30, E-15: 45/45, E-22: 60/60). Atışlar arasında 0,35 s kilit süresi vardır; karşı tedbir bulutları hava direnciyle yavaşlar.

### Düşman yapay zekâsı

- **Avcılar:** `INTERCEPT` (4,5 km üzeri), `DOGFIGHT` (yakın) ve `EVADE` (oyuncu füzesi 2,4 km içindeyse) durumları arasında geçiş yapar. Kaçış manevrası, oyuncuya dik yüksek-G varil dönüşüdür.
- **SAM ve gemiler:** 8,8 km içinde, oyuncu 90 m üzerindeyken kademeli kilit kurar ve `SAM_MISSILE` ateşler. Kilit hızı as yeteneği ve oyuncu stealth katsayısıyla ölçeklenir.
- **Bombardıman uçakları:** Sabit seyirle üsse yaklaşır; `OP-11`'de dörtlü paket hâlinde gelir.
- **Demir Kartal (fortress):** Kuzey Zirve üzerinde dairesel yörüngede döner; 6,5 s aralıklı füze salvosu atar ve 85 m etkin isabet yarıçapına sahiptir.

---

## 🛩️ 3D Kokpit ve HUD

Kokpit, gerçek bir tıklanabilir katman olarak inşa edilir. `InteractiveCockpit_HUD` sınıfı; gövde geometrisini, şalterleri ve ekranları üretir, ardından her karede CanvasTexture'ları günceller.

| Bileşen | Çözünürlük | İçerik |
| --- | ---: | --- |
| **HUD camı** | 768 × 768 | Tırmanma merdiveni, heading, Mach, G, AoA, hedef kutusu, kilit çubuğu |
| **Sol MFD** | 512 × 512 | Radar planı, temas noktaları, kilit konisi |
| **Orta MFD** | 512 × 512 | Taktik harita, rota noktaları, hedef yönü |
| **Sağ MFD** | 512 × 512 | Sistem telemetrisi (gövde, motor, yakıt, karşı tedbir) |

**Tıklanabilir şalterler:** Motor çalıştırma, master arm, iniş takımı, flap, tailhook, kokpit aydınlatması ve gece görüş vizesi. Fare ile üzerine gelindiğinde şalter etiketi görünür; tıklama ses efektini ve HUD bandını tetikler.

**Kamera davranışı:** `V` tuşu 3D kokpit ile dış takip kamerası arasında geçiş yapar. `R` serbest bakış/HMCS modunu açar; sağ tık basılı tutularak da bakış yönlendirilebilir (yaw ±1,65 rad, pitch −0,65…+1,05 rad). Ayar ekranındaki görüş alanı (FOV 60–90) doğrudan kameraya uygulanır.

---

## 🎧 Ses ve Hava Durumu Motoru

`AviationAudio_Weather.ts` tamamen prosedürel bir ses grafiği kurar; hiçbir ses dosyası yüklenmez.

- **Türbin:** Sürekli çalışan osilatör, RPM'e bağlı frekans ve kazanç.
- **Egzoz gürültüsü:** Beyaz gürültü tamponu + düşük geçiren filtre; afterburner açıldığında ayrı filtre ve kazanç katmanı.
- **Olay sesleri:** Sonik patlama, top atışı, füze fırlatma, chaff/flare, şalter klikleri, RWR tonları ve G-strain gürültü patlaması.
- **Müzik:** Savaş yoğunluğuna göre katmanlaşan bas/lead osilatörleri; menüde düşük yoğunluklu tema.
- **Hava durumu:** Bölgeye göre rüzgâr türbülansı vektörü üretilir ve fizik adımına beslenir. Gece fırtınasında şimşek yoğunluğu güneş ışığını `0,55 → 5,0` aralığında anlık olarak yükseltir; 4,5 s soğuma süresi vardır.
- **Kokpit sönümlemesi:** Kokpit kamerasında motor sesi azaltılır; dış takip kamerasında tam seviyeye döner.

---

## 💾 Kariyer, Rütbe ve Kayıt Sistemi

Kariyer kaydı `localStorage` içinde `skyward_sovereign_enessky_v1` anahtarında tutulur. Dosya biçimi:

```
ENESSKY1|<bütünlük-özeti>|<base64 şifreli gövde>
```

Şifreleme, sabit bir tuz ve bayt indeksine bağlı XOR akışıyla yapılır:

```
şifreli[i] = düz[i] XOR anahtar XOR ((i · 31) AND 0xFF)
```

Bütünlük özeti, çözülen verinin bozulup bozulmadığını doğrular; geçersiz biçim veya özet uyuşmazlığında `Geçersiz .enessky dosya biçimi` / `bütünlük doğrulaması başarısız` hatası üretilir.

### Kayıt içeriği

```jsonc
{
  "version": 1,
  "pilotName": "Enes Öztürk",
  "callsign": "SOVEREIGN-1",
  "xp": 0,
  "credits": 1200,
  "airKills": 0,
  "groundKills": 0,
  "flightSeconds": 0,
  "selectedAircraft": "E-16",
  "unlockedWeapons": ["AIM9X_IR", "GBU38_LASER"],
  "aircraftStates": { "E-16": { "unlocked": true, "airframeIntegrity": 100, "engineWear": 100, "sorties": 0 } },
  "missionRecords": { "1": { "completed": false, "bestScore": 0, "grade": "-", "bestTimeSec": 0 } },
  "settings": { "graphicsQuality": "HIGH", "hudColor": "AMBER", "fieldOfView": 72, "gLocEnabled": true, "realisticStall": true },
  "lastSavedIso": "2026-01-01T00:00:00.000Z"
}
```

### Rütbeler

| Rütbe | Gerekli XP | Nişan Kodu |
| --- | ---: | --- |
| Teğmen | 0 | `LT-1` |
| Üsteğmen | 800 | `LT-2` |
| Yüzbaşı | 2.200 | `CPT` |
| Binbaşı | 4.500 | `MAJ` |
| Yarbay | 7.500 | `LTC` |
| Albay | 11.500 | `COL` |
| Filo Komutanı | 16.500 | `CMD` |

**Ekonomi:** Zaferde `450 + skor × 0,35`, başarısızlıkta `100 + skor × 0,10` kredi kazanılır. Görev notu; skor, süre ve gövde bütünlüğü üzerinden `S / A / B / C` olarak hesaplanır. Uçak bakımı ve mühimmat açma harcamaları bu krediden düşülür.

---

## 🏗️ Mimari ve Proje Yapısı

| Dosya | Satır | Sorumluluk |
| --- | ---: | --- |
| `src/App.tsx` | 520 | Ekran durumu, hangar menüsü, görev başlatma, debrief, modaller |
| `src/components/FlightViewport3D.tsx` | 1.051 | WebGL sahnesi, kamera, giriş yönetimi, ana döngü, HUD köprüsü |
| `src/components/HangarLoadoutModal.tsx` | 338 | Filo envanteri, pilon yüklemesi, bakım ve mühimmat geliştirme |
| `src/components/MissionSelectModal.tsx` | 177 | 5 bölge / 15 görev seçimi ve briefing |
| `src/components/SettingsModal.tsx` | 324 | Grafik, ses, HUD rengi, FOV, HOTAS ve fizik ayarları |
| `src/components/EndingCinematic.tsx` | 66 | Kampanya finali sinematiği |
| `src/engine/Aerodynamics_Physics.ts` | 546 | Kaldırma, sürüklenme, itki, yakıt, G, yer/gemi teması |
| `src/engine/Weapons_Radar_Countermeasures.ts` | 618 | Radar taraması, kilit, güdüm, top, chaff/flare, RWR |
| `src/engine/EnemyAceAI_MissionManager.ts` | 814 | 15 görev tanımı, 5 bölge, düşman AI, hedefler, skor |
| `src/engine/InteractiveCockpit_HUD.ts` | 674 | 3D kokpit, 7 şalter, 3 MFD, HUD canvas'ları |
| `src/engine/AircraftModels3D.ts` | 600 | Prosedürel uçak, hangar, gemi, SAM, baraj, fortress modelleri |
| `src/engine/AviationAudio_Weather.ts` | 370 | Web Audio sentezi, rüzgâr türbülansı, şimşek, arazi fonksiyonu |
| `src/engine/FlightAcademy_SaveSystem.ts` | 659 | Kariyer, rütbe, ekonomi, `.enessky` şifreleme/kayıt |

**Katman sınırı**

```
React (App, modaller)
        │  props / callback
        ▼
FlightViewport3D  ──►  Three.js sahnesi (render)
        │
        ├──► Aerodynamics_Physics.step(dt, inputs, terrain, carrier, wind)
        ├──► Weapons_Radar_Countermeasures.update(...)
        ├──► EnemyAceAI_MissionManager.update(...)
        ├──► InteractiveCockpit_HUD.update(...)
        └──► AviationAudio_Weather.updateFlightAudio(...)
```

- Motor sınıfları DOM'a bağımlı değildir; yalnızca Three.js vektörleri ve saf TypeScript kullanır.
- React yalnızca ekran geçişlerini ve HUD özetini yönetir; fizik döngüsü React state'ine bağlı değildir.
- Tüm sahne nesneleri `useEffect` içinde kurulur ve temizleme fonksiyonunda `dispose()` edilir; bellek sızıntısı önlenir.

---

## 🛠️ Kurulum ve Geliştirme

### Gereksinimler

- **Node.js 20+** ve npm
- WebGL 2 destekleyen güncel bir tarayıcı (Chrome, Edge, Firefox, Safari)
- İsteğe bağlı: gamepad / HOTAS

### Adımlar

```bash
# 1) Depoyu klonlayın
git clone https://github.com/EnesBinMalik/skyward-sovereign-the-apex-squadron.git
cd skyward-sovereign-the-apex-squadron

# 2) Bağımlılıkları kurun
npm install

# 3) Geliştirme sunucusunu başlatın
npm run dev
# → http://localhost:3000

# 4) Üretim derlemesi
npm run build

# 5) Derlemeyi önizleyin
npm run preview
```

### Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Vite geliştirme sunucusu (port 3000) |
| `npm run build` | `tsc --noEmit` + Vite üretim derlemesi |
| `npm run preview` | Üretim derlemesini yerelde sunar |
| `npm run lint` | TypeScript tip denetimi (`tsc --noEmit`) |

> **Not:** Arayüz yazı tipleri (Chakra Petch, JetBrains Mono, Plus Jakarta Sans) Google Fonts üzerinden yüklenir. Tamamen çevrimdışı kullanım için yazı tiplerini `index.html` içinden yerel dosyalara yönlendirebilirsiniz.

---

## ⌨️ Kontroller

### Uçuş

| Tuş | İşlev |
| --- | --- |
| `W` / `S` veya `↑` / `↓` | Yükseliş / dalış (pitch) |
| `A` / `D` veya `←` / `→` | Yatış (roll) |
| `Q` / `E` | Sapma (yaw) |
| `Shift` / `Ctrl` veya `+` / `−` | Gaz artır / azalt |
| `Z` / `K` | Hava freni |
| `.` veya `Z` (yerde) | Tekerlek freni |

### Silah sistemleri

| Tuş | İşlev |
| --- | --- |
| `Space` veya sol tık | 20 mm top |
| `F` veya `Enter` | Seçili füze / bombayı ateşle |
| `X` | Chaff |
| `C` | Flare |
| `Tab` | Hedef değiştir |
| `Y` veya `1` | Silah istasyonu değiştir |
| `M` | Radar modu (BVR → HMCS → AIR-TO-GROUND) |

### Sistem ve kamera

| Tuş | İşlev |
| --- | --- |
| `G` | İniş takımı |
| `L` | Flap |
| `H` | Tailhook |
| `B` | Master arm |
| `I` | Motor çalıştır / durdur |
| `N` | Gece görüş vizesi |
| `V` | Kokpit / dış takip kamerası |
| `R` | Serbest bakış / HMCS (sağ tık ile de bakılabilir) |
| `Esc` | Duraklat |

**Gamepad / HOTAS:** Ayarlar ekranından eksen indeksleri, ölü bölge (0,01–0,25) ve pitch/roll/yaw hassasiyeti (0,5–2,0) yapılandırılır. Gaz kolu ekseni otomatik olarak `[−1, 1] → [0, 1]` normalize edilir; ilk tuş (buton 0) top ateşidir.

---

## 🧪 Doğrulama ve Kalite

Bu depo, yayın öncesi aşağıdaki kontrollerden geçirilmiştir:

| Kontrol | Sonuç |
| --- | --- |
| `npm run lint` (`tsc --noEmit`) | ✅ Hatasız |
| `npm run build` | ✅ Başarılı — 1.675 modül dönüştürüldü |
| JS paketi | 941,52 kB → **257,07 kB gzip** |
| CSS paketi | 31,30 kB → **6,34 kB gzip** |
| Şablon artıkları | Kaldırıldı (AI Studio README, `metadata.json`, `bun.lock`, `.env.example`) |
| Kullanılmayan bağımlılıklar | Kaldırıldı (`@google/genai`, `express`, `dotenv`, `motion`, `tsx`, `esbuild`) |
| Görsel doğrulama | Kokpit ve hangar ekranları gerçek tarayıcı oturumunda 2000 × 1250 px alındı |

**Manuel duman testi**

1. Hangar menüsü açılıyor, uçak seçimi ve pilon yüklemesi kaydediliyor mu?
2. `OP-01` pistten kalkış ve rota kapıları geçilebiliyor mu?
3. `OP-04` katapult kalkışı ve tailhook inişi tamamlanıyor mu?
4. Radar kilidi, füze atışı ve chaff/flare aldatması çalışıyor mu?
5. Debrief sonrası kredi/XP artıyor ve `.enessky` dışa aktarılıyor mu?

---

## 🗺️ Yol Haritası

- [x] Aerodinamik fizik çekirdeği (kaldırma, sürüklenme, stall, G-LOC)
- [x] 3 uçak, 6/8 pilon yüklemesi ve mühimmat ekonomisi
- [x] 5 bölge, 15 görev ve artan as yeteneği
- [x] Tıklanabilir 3D kokpit, 3 MFD ve HUD
- [x] Radar modları, RWR, chaff/flare ve güdümlü mühimmat
- [x] Prosedürel ses motoru ve dinamik hava durumu
- [x] `.enessky` şifreli kariyer kaydı ve rütbe sistemi
- [x] HOTAS/gamepad desteği ve ayar ekranı
- [ ] Çok oyunculu hava muharebesi (WebRTC)
- [ ] Görev editörü ve özel senaryo paylaşımı
- [ ] Mobil dokunmatik kokpit düzeni
- [ ] WebGPU render yolu ve gelişmiş gölgeler

---

## 👤 Geliştirici ve Lisans

**Yapımcı, Baş Mimar, Yönetmen ve Tek Sahip:** **Enes Öztürk** — [E-Studios](https://github.com/EnesBinMalik)

- GitHub: [@EnesBinMalik](https://github.com/EnesBinMalik)
- Depo: [skyward-sovereign-the-apex-squadron](https://github.com/EnesBinMalik/skyward-sovereign-the-apex-squadron)

Bu proje **MIT Lisansı** ile lisanslanmıştır. Ayrıntılar için [LICENSE](LICENSE) dosyasına bakın.

**Varlık ve telif notu:** Tüm 3D modeller, dokular, HUD çizimleri ve ses sentezi bu depodaki kod tarafından üretilir. Harici 3D model, görsel veya ses dosyası kullanılmamıştır. Yalnızca arayüz yazı tipleri Google Fonts üzerinden yüklenir.

> Bu yazılım bir simülasyon/eğlence projesidir; gerçek uçuş eğitimi, askerî planlama veya operasyonel kullanım için tasarlanmamıştır.

<div align="center">

**SKYWARD SOVEREIGN: THE APEX SQUADRON** · E-Studios · 2026

</div>

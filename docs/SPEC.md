# Ürün Tanımı

## 1. Amaç

Kullanıcı bütçesini, nasıl kullandığını ve neye önem verdiğini söyler. Site uygun arabaları puanla sıralar, her birini kısaca açıklar, elenenlerin nedenini gösterir ve varsayımlar değişince sıranın nasıl değiştiğini anlatır.

İlk sürümde olmayanlar: üyelik, ilan, kredi hesabı, bayi yönlendirmesi, yorum, fiyat alarmı.

## 2. Sayfalar

| Sayfa | TR adres | EN adres | İçerik |
|---|---|---|---|
| Ana sayfa | `/tr` | `/en` | Canlı metin kutusu (kurallarla ya da yapay zekayla), dört seçimlik oyun, bütçe kaydırıcısı, markalar, sık sorulanlar |
| Anket | `/tr/anket` | `/en/quiz` | En fazla 7 adım |
| Öneriler | `/tr/oneriler` | `/en/results` | Sıralı araçlar, puan, neden, elenenler |
| Katalog | `/tr/arabalar` | `/en/cars` | Tüm araçlar, filtre, sıralama |
| Detay | `/tr/arabalar/[slug]` | `/en/cars/[slug]` | Tüm değerler, her birinin kaynağı ve tarihi |
| Karşılaştırma | `/tr/karsilastir` | `/en/compare` | 2 ya da 3 araç yan yana |
| Senaryo | `/tr/senaryo` | `/en/scenario` | Varsayımları değiştir, yeni sırayı gör |
| Yöntem | `/tr/yontem` | `/en/method` | Puan nasıl hesaplanır, veri nereden gelir |
| Gizlilik | `/tr/gizlilik` | `/en/privacy` | Hangi veri nereye gider |

### Anket

1. Bütçe (üst sınır)
2. Yılda kaç km. Hazır seçenekler: 5.000, 10.000, 15.000, 25.000, 40.000 ya da elle
3. Şehir içi ve şehir dışı oranı
4. Genelde kaç kişi
5. Olmazsa olmazlar: yakıt, vites, gövde (hepsi "fark etmez" olabilir)
6. Evde ya da işte şarj imkanı (elektrikli ve plug-in elenmediyse sorulur)
7. Öncelikler: altı kriter, her biri 0 ile 5 arası, varsayılan 3

Bütçe dışında her soru atlanabilir. Atlanan soru varsayılanla dolar ve bu varsayılan sonuç sayfasında görünür.

### Öneriler

- Üstte anlaşılan tercihler, tek dokunuşla değiştirilebilir.
- Her araçta: sıra, 0-100 puan, fiyat ve tarihi, yıllık yakıt maliyeti, en çok katkı veren iki kriter, en zayıf bir kriter, varsa uyarı, açılabilir puan dökümü.
- "Elenenler" bölümü: araç, tüm nedenleri ve gerçek değer ile sınır. Tek nedenle elenenler önde.
- Sayfadan ayrılmadan yıllık km ve öncelik değiştirilebilir. Sıra değişince her araçta kaç basamak oynadığı ve değişimi en çok etkileyen kriter yazar.

### Katalog

Filtreler: fiyat, yakıt, gövde, vites, koltuk sayısı, marka. Sıralama: fiyat, tüketim, bagaj, güvenlik. Metinle arama. Fiyatı bilinmeyen araç katalogda görünür, önerilmez.

### Detay

Teknik değerlerin yanında "Bilinen sorunlar" bölümü bulunur. Her sorunda ne olduğu, hangi motor ve üretim tarihini etkilediği, önemi, kanıt düzeyi, düzeltilip düzeltilmediği, alırken neye bakılacağı ve kaynağı yazar. Geri çağırmalar ayrı listelenir, şasi numarasıyla resmi sorgu önerilir. Kayıt yoksa "Doğrulanmış kayıt bulamadık. Bu, sorun olmadığı anlamına gelmez" yazar ve son tarama tarihi görünür.

### Karşılaştırma

Bilinen sorunlar ve geri çağırmalar da satır olarak yer alır. Araçlar sorun sayısına göre kazanan ya da kaybeden ilan edilmez, çünkü çok satan araç hakkında daha çok kayıt olur.


Aynı tercih ve varsayımlarla puan, yıllık yakıt ve ham değerler. Her satırda daha iyi değer yalnız renkle değil simge ya da metinle de belirtilir. Değerler eşitse ya da veri yoksa kazanan gösterilmez.

### Senaryo

Değiştirilebilenler: yıllık km, şehir içi oranı, benzin, dizel, LPG, ev ve halka açık şarj fiyatı, evde şarj oranı, plug-in için elektrikli sürüş oranı, öncelikler. Önceki ve yeni sıra yan yana durur. Yıllık yakıt farkı TL olarak yazar. Tek düğmeyle başa dönülür.

## 3. Veri

### Araç kaydı

Zorunlu: `id`, `slug`, `make`, `model`, `modelYear`, `trim`, `powertrain`, `transmission`, `bodyType`, `seats`.

`powertrain`: `petrol`, `diesel`, `lpg`, `hybrid`, `phev`, `bev`.

Bilinmiyorsa `null`: `priceTry`, `consumption.fuelCombined` (L/100 km), `consumption.fuelCity`, `consumption.fuelHighway`, `consumption.electricCombined` (kWh/100 km), `consumption.chargeSustaining` (plug-in, batarya boşken L/100 km), `co2` (g/km, WLTP), `electricRangeKm`, `bootLitres`, `accel0100`, `ncap` (dört yüzde ve test yılı).

Dolu her alan `sources` içindeki bir kayda bağlıdır: `url`, `title`, `retrievedAt`, varsa `publishedAt`.

İsteğe bağlı ek alanlar: motor ve şanzıman kodu, güç, boyutlar, yerden yükseklik, dönüş çapı, ISOFIX, çekme kapasitesi, depo ve batarya kapasitesi, AC ve DC şarj hızı, sürüş destekleri, garanti, bakım aralığı ve fiyatı, lastik ölçüsü, MTV, kasko değeri, satış adedi.

### Model dosyası

`data/models/<slug>.json`, nesil düzeyindedir. Paket kaydı buna `generationId` ile bağlanır.

- `issues`: kronik sorunlar. Alanlar: `title`, `summary`, `component`, `appliesTo` (motor kodu, şanzıman kodu, üretim aralığı, pazar), `severity`, `evidence`, `frequency`, `status`, `remedy`, `buyerCheck`, `repairCost`, `sources`.
- `recalls`: geri çağırmalar. Alanlar: pazar, kurum, numara, tarih, etkilenen üretim aralığı, risk, çözüm, `sources`.
- `reliability`: TÜV, ADAC ve MOT sonuçları ayrı ayrı, yıl, araç yaşı ve örneklemle.
- `coverage`: 15 araştırma maddesinin durumu ve tarihi.

Bir sorun pakete ancak motor kodu, şanzıman kodu ve üretim aralığı uyuyorsa bağlanır. Uyup uymadığı bilinmiyorsa "bu pakette geçerli olup olmadığı doğrulanmadı" yazar.

Kanıt düzeyleri: `official`, `statistical`, `expert`. Doğrulanmamış bildirimler `data/leads` içinde durur, sitede görünmez ve istemciye gönderilmez.

### Varsayımlar

`data/assumptions.json`: yakıt ve elektrik fiyatları, güç türüne göre gerçek tüketim katsayısı. Her biri kaynaklı ve tarihli. Kaynaklı katsayı yoksa 1 kullanılır ve ekranda "fabrika değeri" yazar.

## 4. Hesap

### Eleme

Araç şu durumların herhangi birinde elenir. Bütün nedenler birlikte döner.

| Kod | Koşul |
|---|---|
| `OVER_BUDGET` | fiyat > bütçe |
| `PRICE_UNKNOWN` | fiyat `null` |
| `NOT_ENOUGH_SEATS` | koltuk < kişi sayısı |
| `FUEL_NOT_WANTED` | yakıt seçilenler arasında değil |
| `TRANSMISSION_NOT_WANTED` | vites seçilenler arasında değil |
| `BODY_NOT_WANTED` | gövde seçilenler arasında değil |
| `NOT_ENOUGH_DATA` | ağırlığın %60'ından azı için veri var |

### Yıllık yakıt maliyeti

```
sıvı yakıt = km / 100 × tüketim × katsayı × yakıt fiyatı
elektrik   = km / 100 × kWh × katsayı × ortalama şarj fiyatı
ortalama şarj fiyatı = ev payı × ev fiyatı + (1 − ev payı) × halka açık fiyat
```

- Şehir içi ve şehir dışı değerinin ikisi de varsa tüketim şehir içi oranına göre karıştırılır. Yoksa ortalama değer kullanılır ve ekranda bu orandan etkilenmediği yazar.
- Plug-in: `elektrikli pay × elektrik maliyeti + (1 − elektrikli pay) × chargeSustaining maliyeti`. Fabrikanın karma L/100 km değeri kullanılmaz, çünkü dolu bataryayla ölçülür ve gerçeği düşük gösterir. `chargeSustaining` yoksa maliyet hesaplanmaz. Evde ya da işte şarj yoksa elektrikli pay varsayılanı 0'dır, varsa 0,5'tir. Kullanıcı değiştirebilir.
- Bu rakam yalnızca yakıt ve elektriktir. Vergi, sigorta ve bakım dahil değildir, ekranda da böyle yazar.

### Alt puanlar (0-100, dışına taşarsa sınırda kalır)

| Kriter | Formül |
|---|---|
| `price` | `100 − 80 × (fiyat / bütçe − 0,5) / 0,5` |
| `runningCost` | `100 / (1 + r / 0,25)`, `r = 5 yıllık yakıt / bütçe` |
| `safety` | Euro NCAP'in dört yüzdesinin ortalaması |
| `space` | `(bagaj − 250) / 400 × 100` |
| `performance` | `(14 − 0-100 süresi) / 8 × 100` |
| `emissions` | `(200 − CO2) / 200 × 100` |

Sınırlar sabittir, listedeki diğer araçlara göre değişmez. Böylece bir araç eklenip çıkınca diğerlerinin puanı oynamaz. Yakıt puanı bütçeye oranlandığı için enflasyonla bozulmaz ve km arttıkça az yakanı öne çıkarır.

`emissions` yalnızca egzozdan çıkanı ölçer. Ekranda böyle adlandırılır.

### Toplam

`toplam = Σ(ağırlık × alt puan) / Σ(ağırlık)`. Bütün ağırlıklar 0 ise hepsi eşit sayılır. Verisi olmayan kriter toplama girmez, araçta "eksik veri" etiketi çıkar.

Eşitlikte sıra: düşük yakıt maliyeti, düşük fiyat, `id`.

"Konfor" ve "dayanıklılık" ilk sürümde puana katılmaz. Bilinen sorunlar uyarı olarak gösterilir. Kullanıcı "sorunsuz olsun" yazarsa bunun puanı değiştirmediği söylenir ve uyarılar öne çıkarılır. Puana katılması 9 numaralı karardır.

### Uyarılar (puanı değiştirmez)

- `DIESEL_SHORT_TRIPS`: dizel, yılda 10.000 km altı ve şehir içi %70 üstü. Kısa yolculukta partikül filtresi tıkanabilir.
- `BEV_NO_CHARGER`: elektrikli, evde ve işte şarj yok.
- `PHEV_NO_CHARGER`: plug-in, evde ve işte şarj yok.
- `KNOWN_ISSUE`: pakete uyan, düzeltilmemiş ya da durumu bilinmeyen `safety`, `strands` ya da `costly` sorun.
- `RECALL`: pakete uyan geri çağırma.
- `OLD_PRICE`: fiyat 45 günden eski.

Tarihe bağlı `OLD_PRICE` için bugünün tarihi motora parametre olarak verilir.

### Örnek hesap (test olarak yazılır)

Sayılar yalnızca hesabı sınamak içindir, gerçek araç ya da fiyat değildir.

Bütçe 1.500.000 TL. Ağırlıklar: price 4, runningCost 5, safety 3, space 2, performance 1, emissions 1. Benzin 60 TL/L, elektrik 10 TL/kWh, katsayı 1.

| | A (benzin) | B (elektrik) |
|---|---|---|
| Fiyat | 1.100.000 | 1.450.000 |
| Tüketim | 6 L | 16 kWh |
| Euro NCAP ortalaması | 80 | 88 |
| Bagaj | 450 | 400 |
| 0-100 | 10 sn | 8 sn |
| CO2 | 136 | 0 |

| Yıllık km | A yakıt | A puan | B yakıt | B puan | Birinci |
|---|---|---|---|---|---|
| 5.000 | 18.000 | 67,24 | 8.000 | 66,70 | A |
| 15.000 | 54.000 | 60,21 | 24.000 | 62,13 | B |
| 40.000 | 144.000 | 52,74 | 64.000 | 55,32 | B |

## 5. Serbest metin

Metni kimin okuyacağını kullanıcı seçer. "Kurallarla" varsayılandır, tarayıcıda çalışır ve metni hiçbir yere göndermez. "Yapay zekayla" seçilirse metin `/api/parse` adresine `reader: "ai"` ile gider. Yapay zeka kapalıysa arayüz bunu söyler ve kurallara döner.

Metin tercihlere çevrilir, kullanıcıya düzenlenebilir etiketler olarak gösterilir ve ancak ondan sonra sıralama yapılır. Anlaşılmayan kısım gizlenmez: "Şunu anlayamadık: ..." yazar. Bütçe yazılmadıysa sorulur, tahmin edilmez.

Kural tabanlı ayrıştırıcının geçmesi gereken örnekler:

| Girdi | Beklenen |
|---|---|
| `1,5 milyona otomatik aile arabası` | bütçe 1.500.000, otomatik, öncelik: space ve safety 5 |
| `1.250.000 TL bütçem var, yılda 20 bin km yapıyorum` | bütçe 1.250.000, km 20.000 |
| `900 bin, dizel olmasın` | bütçe 900.000, yakıt: dizel dışında hepsi |
| `en fazla 2 milyon, suv veya sedan, az yaksın` | bütçe 2.000.000, gövde suv ve sedan, runningCost 5 |
| `sehir ici kullaniyorum, elektrikli istiyorum evde sarj var` | şehir içi 0,8, yakıt bev, şarj var, bütçe sorulur |
| `7 kişilik, 2.2 milyon` | koltuk 7, bütçe 2.200.000 |
| `manuel fark etmez` | vites kısıtı yok, bütçe sorulur |
| `under 1.5m, automatic, no diesel` | bütçe 1.500.000, otomatik, dizel dışında hepsi |
| `I drive 30k km a year, mostly highway, budget 1.8 million` | km 30.000, şehir içi 0,2, bütçe 1.800.000 |
| `safe car for two kids, around 1,400,000` | bütçe 1.400.000, safety 5, koltuk 4 |
| `ucuz bir şey` | price 5, bütçe sorulur |
| `asdfgh` | hiçbir tercih, anlaşılmadı mesajı |

Yapay zeka açıkken aynı tablo onunla da denenir. Yapay zeka kuralların bulduğu bir sayıyı değiştirirse kullanıcıya ikisi arasında seçim gösterilir.

## 6. Motorun her zaman doğru olması gereken özellikleri

- Aynı girdi aynı çıktıyı verir.
- Elenen araç önerilenlerde, önerilen araç elenenlerde yoktur. İkisinin toplamı katalogdur.
- Diğer değerleri aynı olan iki araçtan az yakan geride kalmaz.
- Bütçeyi artırmak bütçe nedeniyle elenen araç sayısını artırmaz.
- Bir kriterin ağırlığı 0 ise o kriterin değeri toplamı etkilemez.
- Bütün ağırlıkları aynı sayıyla çarpmak puanı değiştirmez.
- Listeye araç eklemek diğer araçların puanını değiştirmez.
- Kriter katkılarının toplamı, yuvarlama payı dışında gösterilen puana eşittir.

## 7. Dil ve biçim

- Varsayılan dil Türkçe. Dil adreste durur (`/tr`, `/en`).
- İki dil dosyasının anahtarları birebir aynıdır, bunu bir test denetler.
- Para birimi iki dilde de TL'dir. Kur çevirisi yapılmaz.

## 8. Kabul maddeleri

1. Anketi doldurup öneriye ulaşmak iki dilde ve 360 px genişlikte çalışır.
2. Bölüm 5'teki örnekler yapay zeka kapalıyken geçer.
3. Yapay zeka kapalıyken, zaman aşımındayken ve hatalı cevap verdiğinde kullanıcı sonuca ulaşır.
4. Her önerinin açıklaması puan dökümüyle uyuşur.
5. Her elenen araçta bütün nedenler ve değerler görünür.
6. Km ya da öncelik değişince sıra, basamak farkı ve en etkili kriter güncellenir.
7. Katalog filtreleri birlikte çalışır ve adres paylaşılınca aynı liste açılır.
8. Detay sayfasında dolu her değerin kaynağı ve tarihi açılır.
9. Karşılaştırma 2 ve 3 araçla çalışır, dördüncü araç eklenemez ve nedeni yazar.
10. Aynı tercihlerle öneri, karşılaştırma ve senaryo aynı puanı ve aynı yakıt maliyetini gösterir.
11. Hiç araç kalmadığında hangi koşulun gevşetilmesinin kaç araç getireceği yazar.
12. Örnek hesap testi ve bölüm 6'daki özellikler geçer.
13. Detayda her bilinen sorunun etkilenen motoru, üretim aralığı, kanıt düzeyi ve kaynağı görünür. `data/leads` içeriği istemci paketinde yoktur.
14. Klavyeyle ana akış tamamlanır, otomatik erişilebilirlik taramasında ciddi bulgu yoktur.

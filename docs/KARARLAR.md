# Kararlar

Cevabı değiştirmek için "Karar" sütununu düzenle. Boş maddede ajanlar varsayılanla ilerler.

| # | Soru | Varsayılan | Yayını engeller | Karar |
|---|---|---|---|---|
| 1 | Sıfır mı, ikinci el mi? | Yalnızca sıfır. Kronik sorun verisi en çok ikinci elde işe yarar, ama ikinci el fiyatı için izinli kaynak gerekir | Hayır | |
| 2 | Hangi pazar? | Türkiye, fiyatlar TL | Hayır | |
| 3 | Yapay zeka sağlayıcısı ve aylık harcama sınırı? | Kapalı başlar (`AI_ENABLED=false`) | Hayır, kapalıysa | |
| 4 | Fiyatları kim, ne sıklıkta güncelleyecek? | Elle, ayda bir, `veri` ajanıyla | Evet | |
| 5 | Site adı ve alan adı? | Geçici ad | Evet | |
| 6 | Nerede yayınlanacak? | Belirlenmedi | Evet | |
| 7 | Ziyaretçi ölçümü olacak mı? | Yok | Hayır | |
| 8 | Gizlilik metnini kim onaylayacak? | Belirlenmedi | Evet | |
| 9 | Dayanıklılık puana katılsın mı? | Hayır, uyarı olarak gösterilir. Kaynaklar farklı şeyleri ölçer ve her modeli kapsamaz | Hayır | |
| 10 | TÜV, ADAC ve şikayet sitelerinin verisi için izin alınacak mı? | İzin netleşene kadar toplu alınmaz, tek tek bulgu kısa özet ve bağlantıyla verilir | Hayır | |

## Ajanların önerdiği kararlar

Yeni madde biçimi: tarih, sorun, seçenekler, öneri, etkisi.

### 2026-12-27, site testi (rapor: `docs/qa/2026-12-27-01.md`)

Cevap bekleyen maddeler. A1 için önerilen b uygulandı, geri alınabilir. Diğerleri uygulanmadı.

**A1. Şarjı olmayan birine elektrikli araç birinci çıkıyor.**
Sorun: "Şarj yok" yalnızca uyarı üretir, puanı etkilemez. Bütçesi 2,5 milyon olan, yılda 40.000 km'nin %80'ini şehir dışında yapan ve şarjı olmayan birine ilk sırada 350 km menzilli (WLTP) Togg T10F öneriliyor. Halka açık şarj fiyatıyla bile yakıtı ucuz, egzoz salımı da sıfır olduğu için puanı yüksek.
- a) Olduğu gibi kalsın. Uyarı ve menzil artık kartta yazıyor.
- b) Kullanıcı "şarjım yok" dediğinde sonuç sayfasında "Elektriklileri ve plug-in'leri çıkar" düğmesi çıksın.
- c) "Şarjım yok" cevabı elektrikliyi elesin. Menzili uzun olanı da eler.
- d) Yeterli menzil puana ya da elemeye girsin. Yeni bir soru gerekir (en uzun düzenli yol).

Öneri: b. Kararı kullanıcıya bırakır, formülü değiştirmez. Etkisi: küçük arayüz işi. Sonuç sayfasına düğme olarak eklendi, puan ve sıra değişmedi.

**A2. Verisi eksik araç, verisi tam olanın önüne geçebiliyor.**
Sorun: Verisi olmayan kriter ortalamadan çıkıyor. Euro NCAP sonucu olmayan bir araç, güvenliğe 5 veren kişiye bile üst sıralarda çıkabiliyor. Kart eksik olanı adıyla yazıyor, puan etkilenmiyor. 111 paketin 49'unda Euro NCAP sonucu yok.
- a) Olduğu gibi kalsın.
- b) Önemi 4 ya da 5 olan bir kriterin verisi yoksa araç ayrı bir "Verisi eksik ama bakılabilir" listesine insin.
- c) Eksik kriter 0 ya da orta puan sayılsın. Bu, bilmediğimiz bir değeri tahmin etmek olur.

Öneri: b. Etkisi: sıralama değişir, SPEC 4 güncellenir.

**A3. Euro NCAP yıldızı puana girsin mi?**
Sorun: Güvenlik puanı dört yüzdenin ortalaması. Bir yıldızlı Dacia Jogger 54,8, dört yıldızlı Opel Mokka 68 alıyor. Aile için güvenliğe 5 veren kişide Jogger ikinci sırada çıkabiliyor. Ekran artık yıldızı yazıyor ve iki yıldız ve altına "düşük" diyor.
- a) Olduğu gibi kalsın.
- b) İki yıldız ve altının güvenlik alt puanına bir üst sınır konsun.
- c) Uyarı olarak gösterilsin.

Öneri: c. Etkisi: puan değişmez, yeni uyarı kodu gerekir.

**A4. Yakıt türleri arasında gerçek dünya katsayısı farkı.**
Sorun: Benzin 1,21, dizel 1,17 ile çarpılıyor. LPG, hibrit, plug-in ve elektrik için kaynaklı katsayı bulunamadığından 1 kullanılıyor. Karşılaştırma bu dördünün lehine. LPG motoru benzinliyle aynı yapıda olduğu halde en çok o kazanıyor: 15.000 km'de 7,4 L yakan LPG'li Jogger 51.615 TL görünüyor, benzin katsayısıyla 62.505 TL olurdu. Sonuç sayfası, yöntem ve senaryo bunu yazıyor.
- a) Olduğu gibi kalsın, not yeterli.
- b) Kaynaklı katsayı bulunana kadar hiçbirine katsayı uygulanmasın. Karşılaştırma eşit olur, ama benzin ve dizelin masrafı gerçeğin altında görünür.
- c) LPG'ye benzinin katsayısı uygulansın ve ekranda "benzinden alındı" yazsın. Diğer üçü için kaynak aranmaya devam edilsin.

Öneri: önce `veri` kaynak arasın, bulunamazsa b. Etkisi: sıralama ve tutarlar değişir.

**A5. Evde şarj payı varsayılanı 0,8.**
Sorun: "Evde ya da işte şarj var" diyen kişinin şarjının %80'i ev fiyatından sayılıyor. Bu oranın kaynağı yok, bizim seçimimiz. Fiyat farkı büyük olduğu için (3,24 ve 12,99 TL/kWh) yıllık masrafı çok etkiliyor: 15.000 km ve 17,4 kWh/100 km'de pay 0,8 iken 13.542 TL, 1,0 iken 8.451 TL, 0,5 iken 21.177 TL.
- a) 0,8 kalsın. Yöntem sayfasında yazıyor, senaryoda değiştirilebiliyor.
- b) Kaynaklı bir oran bulunup o kullanılsın.
- c) Ankette sorulsun.

Öneri: b, bulunana kadar a. Etkisi: elektrikli ve plug-in masrafları.

**A6. Sunucusuz ortamda yapay zeka hız sınırı.**
Sorun: Ziyaretçi ve günlük sınır sayaçları sunucu sürecinin belleğinde. Sunucusuz ortamda her kopyanın ayrı sayacı olur, kopya kapanınca sıfırlanır. Yani sınır kesin değildir, harcama beklenenden yüksek çıkabilir.
- a) `AI_ENABLED=false` kalsın. Site eksiksiz çalışır.
- b) Kalıcı ortak sayaç (ör. barındırma sağlayıcısının Redis hizmeti) kurulsun. Ayrı hizmet, belki ücret ve gizlilik metnine ek gerekir.
- c) Tek süreçli bir sunucuda yayınlansın. Sınır süreç yeniden başlayana kadar geçerlidir.
- d) Yalnızca sağlayıcının panelindeki aylık harcama sınırına güvenilsin. Sınır dolunca yapay zeka herkes için durur, kurallar çalışmaya devam eder.

Öneri: yayında a. Açılacaksa b ile birlikte d. Etkisi: 3. ve 6. kararlara bağlı.

**A7. Şehir içi sorusu bugün neredeyse hiçbir şeyi değiştirmiyor.**
Sorun: Şehir içi ve şehir dışı tüketimi ayrı bilinen araç yok (WLTP karma değer yayımlanıyor). Cevap yalnızca dizel uyarısını ve kullanıma bağlı sorunları etkiliyor. Senaryo ve anket artık bunu yazıyor.
- a) Soru kalsın.
- b) Ankette yalnızca dizel seçilebiliyorsa sorulsun.
- c) WLTP hız bölümlerinin (düşük, orta, yüksek, çok yüksek) tüketimi toplanıp kullanılsın.

Öneri: c, veri gelene kadar a. Etkisi: `veri` işi, SPEC 3'e yeni alan.

### 2026-12-27, bağımsız denetim

**A8. Geçerliliği doğrulanmamış geri çağırma ve sorunlar sonuç kartında görünsün mü?**
Sorun: Katalogda üretim tarihi ve motor kodu olmadığı için hiçbir kayıt araca kesin bağlanamıyor. Kayıtlar yalnızca araç sayfasında "doğrulanmadı" diye görünüyor, sonuç kartında uyarı çıkmıyor.
- a) Olduğu gibi kalsın. Sonuç sayfasındaki metin artık bunu söylüyor.
- b) Kartta "Bu modelin geri çağırma kaydı var, şasi numarasıyla sor" satırı çıksın. Puan değişmez, SPEC 4 güncellenir.

Öneri: b. Etkisi: `motor` ve `frontend` için küçük iş.

# Veri Kaynakları

`veri` ajanının arama haritası. "Bakıldı" sütunu kaynağın varlığının 27.12.2026'da doğrulandığını gösterir. "Hayır" yazanları kullanmadan önce açıp doğrula ve tabloyu raporunda güncellenecek diye bildir. Kullanım koşulu "bak" olanlarda izin netleşmeden toplu veri alma ve tablo kopyalama.

## Kronik sorun, geri çağırma, dayanıklılık

| Kaynak | Ne verir | Dikkat | Koşul | Bakıldı |
|---|---|---|---|---|
| Üretici ya da distribütörün Türkiye sitesi, geri çağırma sayfası | Türkiye'deki araç için geçerli çağrı | Çoğu yalnızca şasi numarasıyla sorgulanır. Başkasının şasi numarasını kullanma | bak | Hayır |
| GÜBİS, guvensizurun.ticaret.gov.tr | Türkiye'de resmi güvensiz ürün ilanları | Araç kaydı az. Kayıt olmaması sorun olmadığını göstermez | bak | Evet |
| KBA geri çağırma veritabanı, kba.de | Almanya'daki çağrılar: model, kusur, çözüm | Safety Gate'te olmayan çağrıları da içerebilir | bak | Evet |
| EU Safety Gate, ec.europa.eu/safety-gate-alerts | AB geneli güvenlik uyarıları | Üretim tarih aralığını mutlaka al | bak | Evet |
| NHTSA, api.nhtsa.gov | ABD çağrıları, kullanıcı şikayetleri, güvenlik testleri. Ücretsiz, anahtar istemez | ABD motoru ve donanımı farklı olabilir. Çağrı ve şikayet uçlarında tarih biçimi farklı olabilir, gerçek kayıtla sına. Saniyede en fazla 1 istek | Kamu verisi | Evet |
| DVSA anonim MOT verisi, open.data.dvsa.gov.uk | İngiltere'deki muayeneler: marka, model, km, kalma nedeni | Çok büyük dosyalar. Yaş ve km etkisini ayır | Open Government Licence | Evet |
| TÜV Report | Almanya'da yaşa göre muayene kusur oranı | Bakımsızlığı da ölçer, arızayla aynı şey değildir | bak | Evet |
| ADAC Pannenstatistik | Yolda kalma oranı, modele ve ilk tescil yılına göre, bilinen nedenler | Az satan modeller yoktur | bak | Evet |
| Üretici teknik servis bültenleri (yasal ve herkese açık olanlar) | Belirti, etkilenen aralık, çözüm | Sızdırılmış ya da ücretli belgeyi kullanma | bak | Hayır |
| Uzun süre testleri, uzman dergiler, bağımsız motor ve şanzıman ustaları | Nedenin açıklaması | Aynı haberi kopyalayan iki site tek kaynaktır | Kısa özet ve bağlantı | Hayır |
| Şikayet siteleri, forumlar, sahip kulüpleri, video yorumları | Yalnızca ipucu | Kanıt değildir. Koşullar izin vermiyorsa otomatik gezme | bak | Hayır |

## Teknik değer, maliyet, piyasa

| Bilgi | Önce bak | Bakıldı |
|---|---|---|
| Fiyat, donanım, garanti, boyut, lastik ölçüsü | Üretici ya da distribütörün Türkiye fiyat listesi ve broşürü | Hayır |
| WLTP tüketim ve CO2 | Üretici, çapraz kontrol için EEA yeni araç CO2 veri seti | Evet |
| Laboratuvar ile gerçek tüketim farkı | EEA gerçek kullanım veri seti | Evet |
| Çarpışma testi, sürüş destekleri | Euro NCAP model sayfası ve PDF raporu | Hayır |
| Akaryakıt fiyatı | EPDK ve dağıtım şirketleri | Hayır |
| Elektrik ve halka açık şarj fiyatı | EPDK tarifesi, şarj işletmecilerinin fiyat sayfası | Hayır |
| MTV | Gelir İdaresi Başkanlığı güncel tarifesi | Hayır |
| Kasko değeri | Türkiye Sigorta Birliği kasko değer listesi | Hayır |
| Satış adedi, yaygınlık | ODMD ve TÜİK | Hayır |
| Bakım aralığı ve bakım fiyatı | Kullanım kılavuzu, yetkili servisin yayımladığı fiyat | Hyundai ve Kia: Evet, diğerleri: Hayır |
| Parça fiyatı | Üreticinin parça listesi, yoksa uyumlu model yılını yazan satıcı sayfası | Evet |

### Bakım ve parça fiyatı, 27.12.2026 notları

- Hyundai Türkiye periyodik bakım tablosu (PDF, Eylül 2026) ve Kia Türkiye tavsiye edilen bakım fiyatları (PDF, Aralık 2026) KDV dahil, tavsiye niteliğindedir. Kia tablosunda Stonic satırı yoktur. Yeni ayın PDF'i kia.com/tr bakım sayfasından bulunur.
- idefix ve Çiçeksepeti ürün sayfaları açılıyor. Uyum bilgisi satıcının model yılı aralığıdır, motor ve parça numarası çoğunlukla yoktur. Kullanım koşulları incelenmedi, toplu alma yapılmaz.
- Nissan'ın Aralık 2026 sabit bakım fiyatı eski Qashqai (J11) ve X-Trail (T32) içindir, J12 için kullanılmaz.
- autopedya.com.tr kopyalamayı yasaklıyor, kaynak olarak kullanılmaz.
- Geri çağırma için açılan sayfalar: ADAC, ÖAMTC, Autohaus, auto motor und sport. KBA ve Safety Gate kayıtları doğrudan açılmadı.

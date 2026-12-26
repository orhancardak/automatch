# Araba Seçim Sitesi

Bütçeye, kullanım alışkanlığına ve önceliklere göre araba öneren, Türkçe ve İngilizce bir web sitesi. Ürünün tamamı `docs/SPEC.md` içinde. Kod yazmadan önce ilgili bölümünü oku. Açık ürün kararları `docs/KARARLAR.md` içinde.

## Değişmez kurallar

1. **Puanı yapay zeka vermez.** Puan, sıra, eleme ve yakıt maliyeti yalnızca `src/lib/engine` içindeki saf fonksiyonlardan gelir. Yapay zekanın tek işi serbest metni tercih alanlarına çevirmektir.
2. **`AI_ENABLED=false` iken her sayfa eksiksiz çalışır.** Serbest metin de kural tabanlı ayrıştırıcıyla çalışmaya devam eder.
3. **Araç verisi uydurulmaz.** Her değerin kaynağı ve tarihi vardır. Bulunamayan değer `null` olur ve arayüzde "Veri yok" görünür. Tahmin, ortalama ya da akılda kalan rakam yazılmaz.
4. **Araçlar hakkında kanıtsız iddia yayımlanmaz.** Kronik sorun ancak etkilenen motoru, üretim aralığı, kanıt düzeyi ve kaynağıyla gösterilir. Doğrulanmamış bildirim `data/leads` içinde kalır.
5. **Ekrandaki her açıklama gerçek hesaptan üretilir.** "Şu yüzden uygun" cümlesi puan dökümündeki sayılara dayanır.
6. **Görünen her metin iki dilde vardır.** `messages/tr.json` ve `messages/en.json` aynı anahtarları taşır.
7. **Testi geçirmek için test silinmez, atlanmaz, gevşetilmez.** Test yanlışsa neden yanlış olduğu raporda yazılır.
8. **Gizli anahtar koda, loga ya da istemciye girmez.**

## Teknoloji

Projede kurulu bir altyapı varsa onu kullan, değiştirme. Proje boşsa:

- Next.js (App Router), TypeScript `strict`, Tailwind CSS
- Zod: tüm dış veri ve API girdileri
- Vitest: birim testleri. Playwright: uçtan uca testler
- Katalog: depodaki `data/cars.json` ve `data/models`. İlk sürümde veritabanı ve üyelik yok.

Kararlı son sürümleri kur. Bir kütüphanenin API'sinden emin değilsen hafızadan yazma, güncel resmi dokümanına bak.

## Klasörler ve sahipleri

| Yol | İçerik | Sahip |
|---|---|---|
| `src/app/[locale]`, `src/components`, `src/styles`, `messages`, `public` | Sayfalar, bileşenler, metinler | `frontend` |
| `src/lib` | Puan motoru, kural tabanlı metin ayrıştırma | `motor` |
| `src/app/api`, `src/server`, `.github` | API, yapay zeka bağlantısı, katalog yükleme, CI | `backend` |
| `data`, `scripts/data` | Araç kataloğu, varsayımlar, veri betikleri | `veri` |
| `tests/unit` | Birim testleri (`tests/unit/server`: `backend`) | `motor` |
| Kök ayar dosyaları, `package.json` | Proje ayarları ve paketler | `backend` |
| `tests/e2e`, `docs/qa` | Uçtan uca testler, test raporları | `site-doktoru` |

`site-doktoru` hata düzeltirken her klasöre dokunabilir. `denetci` hiçbir dosyayı değiştirmez.

`frontend`, `backend` ve `motor` arasındaki sözleşme `src/lib/engine/types.ts` dosyasıdır. Sahibi `motor` ajanıdır. Önce o yazılır, herkes ona uyar.

## Komutlar

`package.json` içinde şu komutlar hep bulunur ve çalışır:

- `npm run dev`: geliştirme sunucusu
- `npm run build` ve `npm run start`: canlı derleme
- `npm run lint`, `npm run typecheck`
- `npm run test`: Vitest, tek sefer çalışır
- `npm run test:e2e`: Playwright
- `npm run data:check`: katalog şeması, kaynaklar ve makul aralık denetimi
- `npm run check`: lint, typecheck, test, data:check ve build. Bir iş bunun tamamı geçmeden bitmiş sayılmaz.

## Çalışma biçimi

- Küçük adımlarla ilerle. İstenmeyen özellik, paket ya da soyutlama ekleme.
- "Çalışıyor" demeden önce komutu çalıştır ve çıktısını gör. Doğrulayamadığını açıkça yaz.
- Ürün davranışını değiştiren ve iki makul cevabı olan bir konu çıkarsa kendin seçme. Seçenekleriyle `docs/KARARLAR.md` dosyasına ekle, oraya yazma iznin yoksa raporuna yaz. Sonra işin geri kalanına devam et.
- Kullanıcıyla Türkçe konuş. Kod, değişken adları ve commit mesajları İngilizce olsun.
- Canlıya alma, `git push` ve ücretli servis açma yalnızca kullanıcının açık onayıyla yapılır.

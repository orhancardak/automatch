# Yayın

Bu belge siteyi yayına almayı ve geri almayı anlatır. Yayın yalnızca proje sahibinin açık onayıyla yapılır. `docs/KARARLAR.md` içinde "Yayını engeller: Evet" yazan maddeler (4, 5, 6, 8) cevaplanmadan yayına çıkılmaz.

## Ortam değişkenleri

Örnek dosya: `.env.example`. Gerçek değerler yalnızca barındırma sağlayıcısının ayar ekranına girilir, depoya yazılmaz. Hiçbirinin adı `NEXT_PUBLIC_` ile başlamaz.

| Değişken | Zorunlu mu | Varsayılan | Açıklama |
|---|---|---|---|
| `SITE_URL` | Canlıda evet | `http://localhost:3000` | Sitenin herkese açık adresi, `https://` ile ve yolsuz. Ayrıntısı aşağıda |
| `AI_ENABLED` | Hayır | `false` | `true` ya da `false`. `false` iken sitenin tamamı çalışır |
| `AI_PROVIDER` | Hayır | `anthropic` | `anthropic` ya da `fake`. `fake` testler içindir, canlıda reddedilir |
| `AI_MODEL` | `AI_ENABLED=true` ise | yok | Model adı |
| `AI_API_KEY` | `AI_ENABLED=true` ise | yok | Gizli anahtar. Tek bir çalışma alanına (workspace) bağlı olmalı |
| `AI_DAILY_LIMIT` | Hayır | `200` | Bir günde (UTC) en fazla model çağrısı, sunucu süreci başına |
| `TRUSTED_IP_HEADER` | Canlıda `AI_ENABLED=true` ise | yok | Sağlayıcının ziyaretçi IP'sini yazdığı başlık |

Sunucu açılırken değişkenleri denetler. Biri eksik ya da yanlışsa hangisi olduğunu loga yazar ve açılmaz.

`E2E=1` yalnızca uçtan uca testler içindir, `playwright.config.ts` kendisi ayarlar. Canlı ortama girilmez.

### `SITE_URL`

Kanonik adres, dil bağlantıları (hreflang), `robots.txt` ve `sitemap.xml` bununla kurulur (`src/components/page-parts.tsx`). Sayfalar derleme sırasında üretildiği için değer **derleme anında** okunur. Yalnızca çalışma ortamına girmek yetmez, değiştirince yeniden derlenir.

Boş bırakılırsa derleme hata vermez, ama arama motorlarına `http://localhost:3000` adresi verilir. `https://` olmadan yazılırsa (`ornek.com`) derleme `Invalid URL` hatasıyla durur. Önizleme ortamına da canlı adres yazılır, böylece önizleme sayfaları kanonik olarak canlı siteyi gösterir.

### `TRUSTED_IP_HEADER` seçimi

Yalnızca sağlayıcının her istekte kendisinin üzerine yazdığı bir başlık seçilir. Ziyaretçinin gönderebildiği bir başlık seçilirse istek sınırı kolayca aşılır. Vercel'de `x-real-ip` kullanılabilir. Vercel, `x-forwarded-for` başlığının üzerine yazdığını ve `x-real-ip` değerinin bununla aynı olduğunu belgeliyor ([kaynak](https://vercel.com/docs/headers/request-headers)). Başka bir sağlayıcıda ya da önüne ayrı bir vekil sunucu konursa o sağlayıcının belgesine bakılmalıdır.

Bu değişken boşsa ziyaretçi başına sınır uygulanmaz.

## Yapay zekayı açmadan önce

Sayaçlar sunucu sürecinin belleğindedir. Sunucusuz (serverless) ortamda her kopyanın kendi sayacı olur ve kopya kapanınca sayaç sıfırlanır. Bu yüzden orada ne ziyaretçi sınırı ne de günlük sınır kesin bir tavandır.

1. Sunucusuz ortamda kalıcı bir sayaç kurulana kadar `AI_ENABLED=false` kalır. Tek süreçli bir sunucuda günlük sınır, süreç yeniden başlayana kadar geçerlidir.
2. Sağlayıcının kendi panelinde aylık harcama sınırı konur. Kesin tavan budur.
3. `docs/KARARLAR.md` 3. madde (sağlayıcı ve harcama sınırı) cevaplanır.
4. Gizlilik sayfasında, yazılan metnin yapay zeka sağlayıcısına gönderildiği yazar. Seçilen modelin veri saklama süresine sağlayıcının belgesinden bakılır. Bazı modeller 30 günlük saklama gerektirir.
5. Seçilen model yapılandırılmış çıktıyı (`output_config.format`) ve `effort` ayarını desteklemelidir. Desteklemeyen modelde istek hata verir ve site kurallarla cevap vermeyi sürdürür. Logdaki `ai` alanında `http_400` görünür.

## Yayın adımları

1. CI'ın ana dalda yeşil olduğunu gör: `npm run check` ve iki uçtan uca test turu.
2. Fiyat tarihine bak. Fiyatlar 45 günden eskiyse önce katalog güncellenir.
3. Bir önceki çalışan sürümün kimliğini not et (sağlayıcının yayın kimliği ya da commit). Geri alırken gerekir.
4. Ortam değişkenlerini gir. İlk yayında `AI_ENABLED=false`. `SITE_URL` derlemeden önce girilmiş olmalı.
5. Sağlayıcının komutları: kurulum `npm ci`, derleme `npm run build`, çalıştırma `npm run start`. Node.js sürümü en az 22.
6. Önce önizleme adresine yayınla ve aşağıdaki denetimi orada yap.
7. Onay alınınca canlıya al ve denetimi canlı adreste tekrarla.

### Yayın sonrası denetim

`SITE` yerine sitenin adresi yazılır.

```bash
curl -s https://SITE/api/health
# {"version":"...","catalogDate":"YYYY-AA-GG","aiEnabled":false}

curl -s -X POST https://SITE/api/parse -H 'Content-Type: application/json' -d '{"text":"1,5 milyona otomatik aile arabası"}'
# "source":"rules" ve "budgetTry":1500000 görünmeli

curl -sI https://SITE/tr | grep -iE 'content-security-policy|strict-transport-security|x-content-type-options|referrer-policy|permissions-policy'
# beş başlık da görünmeli

curl -s https://SITE/robots.txt | grep Sitemap
# localhost değil, sitenin kendi adresi görünmeli
```

Ardından tarayıcıda `/tr` ve `/en` açılır, anket doldurulup öneriye ulaşılır, konsolda hata olmadığına bakılır.

HSTS başlığı tarayıcıya bir yıl boyunca siteye yalnızca HTTPS ile gitmesini söyler. Alan adında HTTPS'in kalıcı olduğundan emin olmadan canlıya alınmaz.

## Geri alma

**Sorun yalnızca yapay zekadaysa:** `AI_ENABLED=false` yap ve sunucuyu yeniden başlat ya da yeniden yayınla. Kod değişmez, site kurallarla çalışır.

**Sorun yeni sürümdeyse:**

1. Sağlayıcının panelinden not edilen önceki yayına dön. Panelde bu yoksa önceki commit yeniden derlenip yayınlanır.
2. Yayın sonrası denetimi tekrarla. `/api/health` sürümü ve katalog tarihi eskisi olmalı.
3. Ana dalda hatalı değişikliği geri alan yeni bir commit hazırla. Böylece bir sonraki yayın aynı hatayı taşımaz.

Veritabanı yoktur, geri alınacak veri göçü de yoktur. Katalog kodla birlikte yayınlanır, bu yüzden geri alma katalog verisini de eski haline getirir.

**Anahtar sızdıysa:** önce sağlayıcının panelinden anahtarı iptal et, sonra `AI_ENABLED=false` yap, yeni anahtarı ondan sonra gir.

## Log

`/api/parse` her istekte tek satır JSON yazar: istek kimliği, süre, sonuç kodu, `source` ve `ai` (`ok`, `off`, `limited`, `timeout`, `invalid`, `stopped`, `failed` ya da `http_...`). Ziyaretçinin metni, IP adresi ve model cevabı yazılmaz. İstek kimliği cevaptaki `X-Request-Id` başlığıyla aynıdır. Barındırma sağlayıcısının kendi erişim logu IP tutabilir, gizlilik metni yazılırken buna bakılır.

---
name: veri-topla
description: Verilen modeller için kronik sorunlar dahil tüm veriyi toplatır ve ikinci bir gözle doğrulatır.
argument-hint: "[model listesi ya da 'guncelle']"
disable-model-invocation: true
---

İstek: $ARGUMENTS. Boşsa `data` klasörüne bak, kapsamı en eksik 3 nesli öner ve kullanıcıya sor. `guncelle` yazıldıysa fiyatı 45, geri çağırma taraması 90 günden eski olan kayıtları seç.

1. Modelleri nesillere ayır. Her `veri` çağrısına en fazla 3 nesil ver: marka, model, nesil, pazar ve `docs/VERI-KAYNAKLARI.md` yolu. `data/cars.json` ortak dosya olduğu için çağrıları sırayla yap.
2. Her gruptan sonra yeni bir `veri` çağrısı başlat. Görevi yalnızca doğrulama olsun: yazılan her sorunu ve geri çağırmayı kaynağından açsın, motor kodu, üretim aralığı, pazar ve kanıt düzeyini sınasın, tutmayanı düzeltsin ya da `data/leads` içine indirsin. Ona ilk çağrının gerekçesini anlatma.
3. `npm run data:check` çalıştır.
4. Kullanıcıya tablo ver: araç, bulunan sorun, geri çağırma, kapsam (15 üzerinden), doğrulamada elenen, erişilemeyen kaynak. Sonraki grup için onay iste.

"Eksiksiz" deme. Hangi maddelere bakıldığını ve neyin bulunamadığını söyle.

---
name: site-test
description: Siteyi tarayıcıda test ettirir, hataları düzelttirir ve düzeltmeleri doğrulatır.
argument-hint: "[bakılacak sayfa ya da özellik, boşsa tüm site]"
disable-model-invocation: true
---

Kapsam: $ARGUMENTS. Boşsa sitenin tamamı.

1. `site-doktoru` ajanını bu kapsamla çalıştır.
2. Düzeltme yaptıysa `git diff` çıktısına kendin bak: silinen test, belirtiyi örten çözüm ya da kapsam dışı değişiklik var mı? Varsa geri gönder.
3. Büyük görünüm işi çıktıysa `frontend`, sunucu işi çıktıysa `backend`, veri sorunu çıktıysa `veri` ajanına ilet.
4. Bir şey değiştiyse `site-doktoru` ajanını yalnızca değişen yerler için bir kez daha çalıştır. En fazla iki tur yap, kalanları açık sorun olarak bildir.
5. Kullanıcıya özet ver: ne bulundu, ne düzeldi, ne açık kaldı, hangi kararlar onu bekliyor. Commit atma, sor.

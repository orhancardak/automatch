---
name: yayin-kontrol
description: Canlıya almadan önceki son kontrol. Test, bağımsız denetim ve yayın kararı.
disable-model-invocation: true
---

1. `npm run check` ve `npm run test:e2e` çalıştır. Biri kalırsa dur ve bildir.
2. `docs/KARARLAR.md` içinde "yayını engeller" işaretli cevapsız madde varsa listele ve dur.
3. `site-doktoru` ajanını tüm site için çalıştır.
4. Ardından `denetci` ajanını çalıştır. Ona önceki ajanların sonuçlarını anlatma, bağımsız baksın.
5. Engelleyici bulguları sorumlu ajana düzelttir, sonra `denetci` ajanını yeniden çalıştır. En fazla iki tur.
6. Kullanıcıya denetçinin kararını olduğu gibi aktar. Sonuna yayın adımlarını, gereken ortam değişkenlerini ve geri alma adımını ekle.

Yayını kendin yapma. Kullanıcı açıkça "yayınla" dediğinde yap, sonra canlı adreste ana akışı bir kez kontrol et.

---
name: site-kur
description: Siteyi docs/SPEC.md dosyasına göre aşama aşama, doğru ajanlara dağıtarak kurar.
argument-hint: "[aşama numarası, boşsa kaldığı yerden]"
disable-model-invocation: true
---

`docs/SPEC.md` ve `docs/KARARLAR.md` dosyalarını oku. İstenen aşama: $ARGUMENTS. Boşsa depoya bakıp hangi aşamada kalındığını bul ve oradan devam et.

`docs/KARARLAR.md` içinde bu aşamayı engelleyen cevapsız karar varsa önce kullanıcıya sor.

| Aşama | İş | Ajan | Bitti sayılması için |
|---|---|---|---|
| 1 | Önce proje iskeleti ve `package.json` komutları, sonra `src/lib/engine/types.ts` ve Zod şemaları | `backend`, ardından `motor` | Boş proje `npm run check` geçiyor |
| 2a | Puan motoru, kural tabanlı ayrıştırıcı, birim testleri | `motor` | SPEC 4, 5 ve 6 testleri geçiyor |
| 2b | Katalog, bilinen sorunlar ve varsayımlar. `.claude/skills/veri-topla/SKILL.md` adımlarını izle | `veri` | `npm run data:check` geçiyor, doğrulama turu yapıldı |
| 2c | Katalog yükleyici, sağlık kontrolü, güvenlik başlıkları, CI | `backend` | Bozuk kayıt derlemeyi durduruyor, testler geçiyor |
| 3 | Tasarım temeli, anket, öneriler, katalog, detay | `frontend` | Akış iki dilde baştan sona çalışıyor |
| 4 | Karşılaştırma ve senaryo | `frontend` | Üç sayfa aynı araç için aynı sayıyı gösteriyor |
| 5 | Yapay zeka katmanı ve API sınırları | `backend` | Anahtar açıkken, kapalıyken ve hata verirken çalışıyor |
| 6 | Tarayıcıda test ve düzeltme | `site-doktoru` | Engelleyici ve önemli sorun kalmadı |

- 2a ve 2b birlikte yürüyebilir. Diğerleri sırayla gider. Aynı dosyalara dokunan iki ajanı aynı anda çalıştırma.
- Ajana görev verirken aşamayı, ilgili SPEC bölümünü ve bitme koşulunu yaz. Ajan senin konuşma geçmişini görmez.
- Bir ajan başka ajan için istek bıraktıysa o isteği sahibine ilet.
- Her aşamanın sonunda bitme koşulunu kendin çalıştırıp gör. Sonra kullanıcıya kısa özet ver ve sonraki aşama için onay iste.

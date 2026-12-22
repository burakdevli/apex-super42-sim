# APEX SUPER42 — CNC Torna Simülatörü

APEX SUPER42 torna, Syntec 22TB + ST4022T kumanda paneli ve Robust 80 çubuk sürücünün tarayıcıda çalışan, cıvatasına kadar sökülebilen 3D eğitim simülatörü. Arayüz ve eğitim içeriği Türkçedir.

Bütün geometri kodla üretilir: `src/cad-assets` altındaki parametrik modeller derleme anında OpenCascade ile katı modele, oradan da tek bir ikili dosyaya dönüşür. Depoda hazır 3D dosya veya fotoğraf yoktur.

## Çalıştırma

```bash
npm ci
npm run assets   # parametrik CAD -> public/assets/machine.apx
npm run dev      # http://localhost:5173
npm test         # birim testleri
npm run build && npm run e2e
```

## Klasörler

| Klasör | Görev |
|---|---|
| `src/spec` | Makine ölçüleri, panel yerleşimi, ortak tipler |
| `src/cad-assets` | Parametrik CAD üreticileri |
| `src/assembly-engine` | Sökme/takma bağımlılık grafiği |
| `src/cnc-core` | Syntec durum makinesi, G kodu yorumlayıcı, eksen hareketi |
| `src/machining-csg` | Talaş kaldırma ve ölçme |
| `src/fault-engine` | Sıkışma ve arıza modeli |
| `src/academy-tr` | Türkçe eğitim içeriği |
| `src/ui-hud` | Arayüz |
| `src/scene` | Çizim motoru |

Mühendislik verisi ve kaynakları: [docs/DENETIM.md](docs/DENETIM.md). Kullanılan açık kaynak projeler: [docs/REPOLAR.md](docs/REPOLAR.md).

Bu proje bağımsız bir eğitim çalışmasıdır; Syntec firmasının ürünü değildir. Makine başında daima üretici kılavuzu geçerlidir.

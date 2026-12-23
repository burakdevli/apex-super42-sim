# APEX SUPER42 — CNC Torna Simülatörü

APEX SUPER42 torna, Syntec 22TB + ST4022T kumanda paneli ve Robust 80 çubuk sürücünün tarayıcıda çalışan, cıvatasına kadar sökülebilen 3D eğitim simülatörü. Arayüz ve eğitim içeriği Türkçedir.

**Canlı:** https://burakdevli.github.io/apex-super42-sim/

1. **Söküm:** 1500'den fazla parça, iş emirleri, serbest söküm, patlatma, kesit, röntgen.
2. **Çalıştırma:** işleyen 22TB ve ST4022T pano, Robust kumandası, takım yuvaları, 173E ve ER25 pens seçimi, 7 örnek iş, ölçü raporu, 13 arıza ve kök neden görünümü.
3. **Eğitim:** 8 modül, sınavlar ve 3D görevler.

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

## Sınırlar

- Kabin içi yerleşim, takım yuvası sırası ve bazı pano tuşlarının PLC görevi fotoğrafta yoktur; bunlar varsayımdır ve denetim dosyasında işaretlidir.
- G kodları Syntec torna kılavuzuna göre Tip C'dir (Pr3201 = 1); Tip A ve B seçilebilir. Gerçek makinenin tipi bilinmiyor. Bu programlar eğitim içindir, makinede doğrudan çalıştırılmaz.
- `MLC-100` ve üstü alarm numaraları ile bazı M kodları simülatöre özeldir. Desteklenmeyen G kodları COR-100 alarmı verir; liste denetim dosyasındadır.
- 45° delik, ağzından görünen çukur olarak işlenir; eğik kanalın alt oyuğu modellenmez.
- Kesme verileri ve bakım süreleri genel atölye değeridir.

Bu proje bağımsız bir eğitim çalışmasıdır; Syntec firmasının ürünü değildir. Makine başında daima üretici kılavuzu geçerlidir.

# DEVAM — APEX SUPER42 Simülatörü

Yeni oturum önce bu dosyayı, sonra `docs/DENETIM.md` dosyasını okur. Fotoğrafları tekrar incelemeye gerek yoktur; içerikleri denetim dosyasındadır.

## Durum

| Milestone | Durum |
|---|---|
| M1 Denetim, repo, mimari | **bitti.** Canlı: https://burakdevli.github.io/apex-super42-sim/ (CI, GitHub Pages) |
| M2 Parametrik 3D + Bölüm 1 | CAD modeli tamam (1484 parça, 651 bağlantı elemanı). Söküm arayüzü yapılıyor |
| M3 Panel + takım magazini | geometri ve kontrol kaydı (`src/spec/panel.ts`) hazır, işlevler yok |
| M4 İşleme + sıkışma motoru | başlamadı |
| M5 Eğitim merkezi | başlamadı |
| M6 Cila, red-team, yayın | başlamadı |

## Kesin kurallar

- Kök dizindeki `*.jpg`, `*.pdf` ve `CLAUDE.md` repoya girmez (`.gitignore`). İçlerinde ticari yazışma ve müşteri bilgisi var.
- Kişi adı, seri no, telefon ve müşteri firma adı hiçbir commit'e yazılmaz. Repo public olacak.
- Git kimliği repo içinde GitHub noreply adresidir. Değiştirme.
- PDF'teki skill, eklenti ve MCP sunucuları kurulmaz. Yalnızca kütüphane bağımlılığı alınır.
- Headless Chrome varsayılan olarak yazılımsal GL kullanır. FPS testi önce GPU adını doğrular.

## Mimari kararlar

1. Vite + TypeScript + Three.js (WebGL2). React yok: binlerce parçada reconciler yükü istemiyoruz.
2. Geometri: `replicad` (OpenCascade B-rep) ile derleme anında üretilir, GLB olarak paketlenir.
3. Çizim: malzeme başına bir `BatchedMesh`. Her parça ayrı hareket eder, çizim çağrısı sayısı malzeme sayısı kadar kalır.
4. Talaş kaldırma: kutupsal alan `r(z, θ)` + delik profili. Tornalama, düzlük, altıköşe çubuk ve diş aynı modelle çözülür. Web Worker içinde çalışır.
5. `cnc-core`, `machining-csg` ve `fault-engine` DOM ve Three.js kullanmaz. Node'da birim testi yapılır.
6. Panel kontrolleri tek kayıttan (id, lejant, işlev, mesh) üretilir. "Ölü tuş yok" testi bu kayıttan çalışır.

## Sahibinden beklenen bilgiler

`docs/DENETIM.md` bölüm 8 (Ç1–Ç4) ve bölüm 9.

## Kod haritası

- `scripts/build-assets.ts`: `src/cad-assets/parts/*.ts` modüllerini paralel işçilerde OpenCascade ile derler, `public/assets/machine.apx` üretir. Önbellek `.cache/assets`. Dosya repoda değil; `npm run assets` ve CI üretir.
- `src/spec/layout.ts`: yerleşim ve eksen referansları. `src/spec/stations.ts`: 17 yuva ve eksen sınırları. `src/spec/tools.ts`: takım kütüphanesi. `src/spec/panel.ts`: bütün pano kontrolleri.
- Eksenler: dünya +X = torna Z, +Y = torna Y, −Z = torna X (Kule 1). Kule 2 X yönü +Z. Birim mm; sahne kökü 0,001 ölçekli.
- Düğümler: `mil`, `cekme`, `t1z/t1x/t1y`, `t2z/t2x`, `ist1..17`, `kapi`, `yakala/yakalak`, `fitici`, `fkapak`, `ftabla`, `fv`, `n.*` (pano).
- `src/scene/parts.ts`: toplu çizim, LOD, seçim. `src/scene/materials.ts`: malzemeler, hayalet ve kesit gölgelendiricisi.
- `node scripts/shot.ts cikti.jpg "px,py,pz,tx,ty,tz;..." [js]`: dev sunucusundan ekran görüntüsü.

## Sıradaki adım

Bölüm 1 arayüzü: `src/assembly-engine` (bağımlılık grafiği), HUD kabuğu, etiketler (`src/scene/labels.ts`). Sonra M3.

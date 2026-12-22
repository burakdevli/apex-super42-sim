# DEVAM — APEX SUPER42 Simülatörü

Yeni oturum önce bu dosyayı, sonra `docs/DENETIM.md` dosyasını okur. Fotoğrafları tekrar incelemeye gerek yoktur; içerikleri denetim dosyasındadır.

## Durum (2026-12-23)

| Milestone | Durum |
|---|---|
| M1 Denetim, repo, mimari | **bitti.** Canlı: https://burakdevli.github.io/apex-super42-sim/ (CI, GitHub Pages) |
| M2 Parametrik 3D + Bölüm 1 | **çalışıyor.** 1543 parça, 703 bağlantı elemanı, 11 iş emri, serbest söküm, patlatma, kesit, röntgen |
| M3 Panel + takım magazini | **çalışıyor.** 22TB, ST4022T, Robust kumandası; 2B ve 3B pano tarayıcıda tuş tuş sınandı |
| M4 İşleme + sıkışma motoru | **çalışıyor.** 6 iş, 12 arıza, röntgende temas okları, kurtarma sırası |
| M5 Eğitim merkezi | **çalışıyor.** 8 modül, 37 ders, sınavlar, 3B görevler |
| M6 Cila, red-team, yayın | sürüyor: tablet denemesi, kare hızı, red-team, son yayın |

## Doğrulananlar

- Birim: 28 test (`npm test`, PowerShell'den). Kayıt, işler, 12 arıza, pano, söküm grafiği, müfredat.
- Tarayıcı (`npm run e2e`): 2B ve 3B pano tuşları, Robust kumandası, 6 rehberli iş, 6 pano görevi, 12 arıza görevi, bütün dersler, serbest söküm.
- `URL=http://127.0.0.1:5173/ npx playwright test <dosya> -g "<ad>"` dev sunucusunda çalıştırır. Parçalara bölerek çalıştırın.

## Bulunan ve düzeltilen hatalar

- `Stage.frame`: kare içinde `dirty()` çağrılınca döngü iki kez sıraya giriyordu ve katlanıyordu; iç bakışta 2–4 s donma yapıyordu.
- Piksel başına karma gürültüsü 3B dokuya taşındı; hayalet parçalar ışık hesabı yapmadan çıkıyor; dış kabuk önce, zemin en son çiziliyor.
- Uyarlamalı çözünürlük: hareket sürerken GPU süresi ölçülür, durunca tam çözünürlük çizilir (`Stage.learn`, `settle`).
- Makine boşken kare çizilmez (`MachineView.apply` imza karşılaştırır).
- T.H.OUT bir basışta güvenli konuma kadar sürer. Arıza kurtarmada iki kule de çekilmelidir; Kule 2 delikte kalırsa sürülen çubuk ona çarpar.
- Rehberde "Benim yerime yap" çift tıklanınca acil duruş geri basılıyordu.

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

- `src/assembly-engine/graph.ts`: söküm grafiği ve iş emirleri. `lab.ts`: seçim, animasyon, kesit, patlatma.
- `src/cnc-core/sim.ts` worker içinde çalışır; `client.ts` ana iş parçacığı tarafıdır.
- `src/scene/machine-view.ts`: anlık görüntüyü 3B sahneye uygular. `labels.ts`: pano yazıları ve ekranlar.
- `src/ui-hud/shell.ts`: bölümler, kısayollar, 3B girdi. `section1/2/3.ts`, `dock.ts` (2B pano), `guide.ts` (rehber).
- `src/academy-tr/lessons.ts` ve `tasks.ts`: müfredat ve görevler.

## Sıradaki adım

1. Tablet boyutlarında (1180×820, 820×1180) dokunma ve taşma denemesi: `tests/e2e/tablet.spec.ts`.
2. Kare hızı testi: `tests/e2e/performans.spec.ts` (GPU adı doğrulanır).
3. Notu olmayan ana parçalara açıklama, eksik etiketler.
4. Red-team turu, README ve DENETIM güncellemesi, son yayın ve canlı kontrol.

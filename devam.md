# DEVAM — APEX SUPER42 Simülatörü

Yeni oturum önce bu dosyayı, sonra `docs/DENETIM.md` dosyasını okur. Fotoğrafları tekrar incelemeye gerek yoktur; içerikleri denetim dosyasındadır.

## Durum (2026-12-23)

| Milestone | Durum |
|---|---|
| M1 Denetim, repo, mimari | **bitti.** Canlı: https://burakdevli.github.io/apex-super42-sim/ (CI, GitHub Pages) |
| M2 Parametrik 3D + Bölüm 1 | **çalışıyor.** 1554 parça, 687 bağlantı elemanı, 11 iş emri, serbest söküm, patlatma, kesit, röntgen |
| M3 Panel + takım magazini | **çalışıyor.** 22TB, ST4022T, Robust kumandası; 2B ve 3B pano tarayıcıda tuş tuş sınandı |
| M4 İşleme + sıkışma motoru | **çalışıyor.** 6 iş, 12 arıza, röntgende temas okları, kurtarma sırası |
| M5 Eğitim merkezi | **çalışıyor.** 8 modül, 37 ders, sınavlar, 3B görevler (8 pano görevi, 11 söküm, 12 arıza) |
| M6 Cila, red-team, yayın | red-team turu tamam; son test sonuçları aşağıda |

## Doğrulananlar

- Birim: `npm test`, PowerShell'den. Kayıt, işler, 12 arıza, pano, söküm grafiği, müfredat, ray kilidi, yardımcı üniteler, stok ağı ve bütün geometrilerin üçgen yönü.
- Tarayıcı: 2B ve 3B pano tuşları, Robust kumandası, 6 rehberli iş, 8 pano görevi, 12 arıza görevi, bütün dersler, serbest söküm, tablet boyutları.
- `npm run e2e` önizleme sunucusunu 30 saniyede açamazsa testler hiç koşmaz. Önce `npx vite preview --port 4173 --strictPort --host 127.0.0.1` başlatıp `URL=http://127.0.0.1:4173/` ile çalıştırın.
- `URL=http://127.0.0.1:5173/ npx playwright test <dosya> -g "<ad>"` dev sunucusunda çalıştırır. Parçalara bölerek çalıştırın.

### Son ölçümler (`6cb5d63`)

- Birim 33/33, işlevsel tarayıcı testi 55/55. Yayındaki adreste kontrol, eğitim ve tablet paketi 15/15.
- Intel HD 630, 1440×900: 57,5–58,1 kare/s, p95 18–20 ms. Hareket sırasında çözünürlük oranı 0,60–0,65'e iner, durunca 1 olur.

### Bilinen ve uygulamadan gelmeyen takılma

- Sahne birkaç saniye durduktan sonra başlayan sürüklemede bazen tek bir 130–460 ms'lik boşluk olur. İzde süre `DXGISwapChainImageBacking::Present` içinde geçiyor.
- Görünür Chrome penceresinde 12 sürüklemede 1 kez (302 ms), headless'ta 10 sürüklemede 5 kez ölçüldü. Çözünürlük sabit 1'e kilitlenince de sürüyor (10'da 4).
- Uygulamadan hiçbir kod içermeyen boş bir WebGL sayfası aynı ritimde aynı boşluğu verdi (10'da 3; 269–344 ms). Kaynak bu bilgisayardaki Chrome/Intel sürücüsüdür; başka bilgisayarda ölçülmedi.

## Bulunan ve düzeltilen hatalar

- `Stage.frame`: kare içinde `dirty()` çağrılınca döngü iki kez sıraya giriyordu ve katlanıyordu; iç bakışta 2–4 s donma yapıyordu.
- Piksel başına karma gürültüsü 3B dokuya taşındı; hayalet parçalar ışık hesabı yapmadan çıkıyor; dış kabuk önce, zemin en son çiziliyor.
- Uyarlamalı çözünürlük: hareket sürerken GPU süresi ölçülür, durunca tam çözünürlük çizilir (`Stage.learn`, `settle`).
- Makine boşken kare çizilmez (`MachineView.apply` imza karşılaştırır).
- T.H.OUT bir basışta güvenli konuma kadar sürer. Arıza kurtarmada iki kule de çekilmelidir; Kule 2 delikte kalırsa sürülen çubuk ona çarpar.
- Rehberde "Benim yerime yap" çift tıklanınca acil duruş geri basılıyordu.

### Red-team turunda bulunanlar

- Stok ağı ve bütün hortumlar ters sarılıydı; ekranda içleri görünüyordu. `ag.test.ts` ve `sarim.test.ts` bunu yakalar.
- Besleyici rayları boyuna çizilmişti; fotoğrafta enine. Yeniden modellendi, yana çekme ve kilit çalışır.
- Gazlı amortisörün mili kapak açılınca gövdeden çıkıyordu. Bağlantı noktaları 266–481 mm boya göre yeniden seçildi.
- El kumandası yazıları yüzeyin 17 mm önünde duruyordu. Beyaz levhalarda `polygonOffset` kapalıdır; açılırsa tuşları örter.
- Uyarı levhaları, Robust logosu, kapı kulpu, hava şartlandırıcı, regülatör göstergeleri ve yağlama etiketi fotoğraftan yeniden yapıldı.
- Pano sıcaklığı hesaplanıyor ama gösterilmiyordu. Klima artık 3B'de açılıp kapanır, sınırı aşınca MLC-131 gelir.

## Kesin kurallar

- Kök dizindeki `*.jpg`, `*.pdf` ve `CLAUDE.md` repoya girmez (`.gitignore`). İçlerinde ticari yazışma ve müşteri bilgisi var.
- Kişi adı, seri no, telefon ve müşteri firma adı hiçbir commit'e yazılmaz. Repo public.
- Git kimliği repo içinde GitHub noreply adresidir. Değiştirme.
- PDF'teki skill, eklenti ve MCP sunucuları kurulmaz. Yalnızca kütüphane bağımlılığı alınır.
- Headless Chrome varsayılan olarak yazılımsal GL kullanır. FPS testi önce GPU adını doğrular.

## Mimari kararlar

1. Vite + TypeScript + Three.js (WebGL2). React yok: binlerce parçada reconciler yükü istemiyoruz.
2. Geometri: `replicad` (OpenCascade B-rep) ile derleme anında üretilir, tek ikili dosyaya (`machine.apx`) paketlenir.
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

1. `docs/DENETIM.md` bölüm 8, 9 ve 10'daki sorulara makine sahibinden gelen yanıtları işle.
2. Gerçek tablette kare hızı ölç. Şimdiye kadar yalnız masaüstü tarayıcıda tablet boyutu denendi.

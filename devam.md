# DEVAM — APEX SUPER42 Simülatörü

Yeni oturum önce bu dosyayı, sonra `docs/DENETIM.md` dosyasını okur. Fotoğrafları tekrar incelemeye gerek yoktur; içerikleri denetim dosyasındadır.

## Durum

| Milestone | Durum |
|---|---|
| M1 Denetim, repo, mimari | sürüyor |
| M2 Parametrik 3D + Bölüm 1 | başlamadı |
| M3 Panel + takım magazini | başlamadı |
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

## Sıradaki adım

Bağımlılıkları doğrula, `replicad` hattını Node'da dene, boş sahneyi GitHub Pages'e yayınla.

# DEVAM — APEX SUPER42 Simülatörü

Yeni oturum önce bu dosyayı, sonra `docs/DENETIM.md` dosyasını okur. Fotoğrafları tekrar incelemeye gerek yoktur; içerikleri denetim dosyasındadır.

## Durum (2026-12-23)

| Milestone | Durum |
|---|---|
| M1 Denetim, repo, mimari | **bitti.** Canlı: https://burakdevli.github.io/apex-super42-sim/ (CI, GitHub Pages) |
| M2 Parametrik 3D + Bölüm 1 | **çalışıyor.** 1939 parça, 873 bağlantı elemanı, 11 iş emri, serbest söküm, patlatma, kesit, röntgen, yedek raf |
| M3 Panel + takım magazini | **çalışıyor.** 22TB, ST4022T, Robust kumandası; 2B ve 3B pano tarayıcıda tuş tuş sınandı |
| M4 İşleme + sıkışma motoru | **çalışıyor.** 7 iş, 13 arıza, röntgende temas okları, kurtarma sırası |
| M5 Eğitim merkezi | **çalışıyor.** 8 modül, 38 ders, sınavlar, 3B görevler (8 pano görevi, 11 söküm, 13 arıza) |
| M6 Cila, red-team, yayın | red-team turu tamam; kabin içi fotoğraf düzeltmesi (23.12.2026) yayında; son test sonuçları aşağıda |

## Doğrulananlar

- Birim: `npm test`, PowerShell'den. Kayıt, işler, 13 arıza, pano, şartname maddeleri, finiş yüzeyi, söküm grafiği, müfredat, ray kilidi, yardımcı üniteler, stok ağı ve bütün geometrilerin üçgen yönü.
- Tarayıcı: 2B ve 3B pano tuşları, Robust kumandası, 7 rehberli iş, 8 pano görevi, 13 arıza görevi, pens ve yedek raf arayüzü, bütün dersler, serbest söküm, tablet boyutları.
- `npm run e2e` önizleme sunucusunu 30 saniyede açamazsa testler hiç koşmaz. Önce `npx vite preview --port 4173 --strictPort --host 127.0.0.1` başlatıp `URL=http://127.0.0.1:4173/` ile çalıştırın.
- `URL=http://127.0.0.1:5173/ npx playwright test <dosya> -g "<ad>"` dev sunucusunda çalıştırır. Parçalara bölerek çalıştırın.

### Son ölçümler (2026-12-23, kabin içi fotoğraf düzeltmesinden sonra)

- Birim 96/96, işlevsel tarayıcı testi 62/62, performans 3/3.
- Intel HD 630, headless Chrome: 55,1–57,8 kare/s, p95 en çok 22 ms, en uzun kare 28,8 ms. En düşük değer iç bakışta işleme sırasında. Önceki ölçüm 57,9–60,1 kare/s idi; yeni kabin ve kule parçaları sahneyi ağırlaştırdı, ayrıntılı neden araştırılmadı.
- 22TB'nin bütün sayfaları yeni çerçevede tek tek görüntülendi; taşma yok.

### Kılavuz düzeltmesi (2026-12-23, beş yeni Syntec PDF'i)

- Sahip klasöre Lathe Programming, CNC Alarm, Driver Alarm, System Data ve Mill kılavuzlarını ekledi. Bulgular `docs/DENETIM.md` 3c'de. PDF'ler ve metinleri repoya girmez.
- Eski sürümün hatası: programlar Tip A idi, alarm numaralarının bir kısmı uydurmaydı (`OP-001` acil duruş, `MOT-090`, `SPD-020` gibi). Hepsi kılavuza göre değişti.
- `src/cnc-core/dialect.ts`: `Pr3201` tablosu. Çekirdek yalnız **Tip C** bilir; `toC` girişte, `fromC`/`emit`/`gsay` ekranda çevirir. İşler `programs.ts` içinde bir kez, Tip C ile yazılır.
- `src/cnc-core/gcode.ts`: ondalık kuralı (noktasız diş `F` birimi 0,0001 mm/dev), G91, G04.1 bekleme, R seviyeli delik çevrimleri, M98 H/L ve M99 P, COR ve MAR alarmları. İşlenmeyen kodlar sessiz geçmez, COR-100 verir.
- `src/spec/alarms.ts`: kullanılabilen Syntec numaraları. Yeni kod önce buraya eklenir; `gkod.test.ts` bütün `src` klasörünü tarar.
- Tip seçimi: Program sekmesi veya 22TB Sys. Setting son satırı (Login ister). Değiştirilmemiş örnekler çevrilir, kullanıcının yazdığı program çevrilmez.
- M kodları: canlı mil M63/M64/M65 (kılavuzdaki ikinci mil), çubuk sürme M60 (simülatöre özel; M70 kılavuzda başka iş yapar).
- Bu arada bulunan üç eski hata: `M98` alt programı makinede hiç bulamıyordu; 22TB'de yapılan program değişikliği yandaki Program sekmesine yansımıyordu; sekme açıkken iş değişince eski program görünüyordu.

### Üretici araştırması (2026-12-23, bitti)

- İstek: makinenin üretici belgelerini (CAD, şemalar, M kodu ve MLC listesi, tuş görevleri, Robust 80 kılavuzu) internetten bulmak. Süre sınırı yok.
- Üretici: APEX CNC, RED Makine'nin markası. SUPER42 = sitedeki **Super X** (https://apexcnc.com.tr/en/our-products/super-x/). Strok, ağırlık ve dış ölçüler föyle aynı. Sayfanın Türkçe tablosu yanlış (başka modelin değerleri); İngilizce tablo ve broşür doğru. Sitede devir 4500, föyde 5000 dev/dak.
- Dosyalar `D:\APEX\uretici-belgeleri\` klasöründe: broşürler, Super X fotoğrafları (3 ve 5 kabin içi, 4 sacsız gövde), `notlar/`. Klasör `.git/info/exclude` ile repo dışıdır; hiçbir zaman commit'e girmez.
- Fotoğraflara göre simülatörün iç yerleşimi yanlış, **henüz düzeltilmedi**: Kule 2 dik kolondur, 5 delik takımı alt alta durur, X2 dikeydir. Kule 1'de canlı takım kutusu üstte, torna katerleri alttadır.
- Asıl fabrika: **Lichi / 力驰** (Foshan Shunde Lichi Machinery, https://www.lichicnc.com). Kanıt: Super X'te aynanın arkasındaki halkada LICHI yazısı ve gövdesinde LC döküm işareti; Apex'in 2024 Super X fotoğrafı, Lichi LC-L46S sayfasındaki fotoğrafla aynı. Super X'in Lichi model kodu bulunamadı.
- Dört arama da bitti. Birleşik rapor: `uretici-belgeleri/RAPOR-uretici-arastirmasi.md`; ayrıntılar `notlar/1`–`4`. Belgeler üreticilerin telif hakkındadır, repoya konmaz.
- Makineye özel ladder, M kodu listesi ve MLC 65+ alarmları internette yok. Makinenin MB yedeğinde bulunmaları beklenir.
- Robust 80: kılavuz ve alarm listesi yayımlanmamış. Ölçü resmi, HMI ana sayfası ve arayüz kartının sinyal adları bulundu. Kartları Dağlı Makina yapıyor.
- Sahibinden beklenen: MB yedeği, tip plakası ve pano içi fotoğrafları. İç yerleşimi düzeltmek ayrı iştir; sahibi isteyince yapılır.
- Ayrı iş (bitti): makinedeki bor yağı kaçağı için 4 sayfalık Türkçe PDF hazırlandı, `uretici-belgeleri/bor-yagi-kacagi/` klasöründe. Baş şüphe: sıvı gövde altında tanka dönemiyor (talaş tıkaması ya da yerine oturmamış tank). Kesin neden, pompa açıkken gövde altına bakılınca belli olur; sahibinden video bekleniyor.

### Doluluk göstergesi (2026-12-23)

- `.claude/hooks/doluluk.mjs`, Claude'a bağlam doluluğunu ve 5 saatlik kotayı gösterir. `.claude/settings.local.json` onu her istemde ve her araç grubundan sonra çalıştırır. İki dosya da yalnızca bu bilgisayardadır; `.claude/` repoya girmez.
- Satır her istemde ve her yeni %10 basamağında gelir. %90'da "devam.md yaz, commit et, gönder" uyarısına döner ve `devam.md` yazılana kadar 3 dakikada bir yinelenir.
- Bağlam, oturum kaydındaki son yanıtın token sayısıdır. Tavan 367.000 token: otomatik sıkıştırma orada çalışır. %90 = 330.300 token.
- Kota, `claude -p "/usage"` çıktısından okunur (ücretsiz, model çağrısı yok) ve 5 dakikada bir yenilenir. Git Bash'te elle çalıştırırken başına `MSYS_NO_PATHCONV=1` yazılır.
- Otomatik devam: kota %90'a gelince `devam.md` yazılır, yeni iş başlatılmaz ve hook, sıfırlanmadan 3 dakika sonrasına tek seferlik `CronCreate` görevi kurdurur (istem `KOTA-DEVAM` ile başlar). Görev oturumu uyandırır ve iş bu dosyadan sürer. Görev yalnızca oturum ve bilgisayar açıkken çalışır.
- Sınırları: ölçüm bir araç grubu geriden gelir. Oturum saatlerce boşta kalırsa Claude Code bağlamı %90'a varmadan da sıkıştırabilir (bir kez 207.709 tokende oldu); o durumda uyarı gelmez. Bu yüzden `devam.md` her alt adımın sonunda ve yarım iş bırakılırken de güncellenir.
- Elle ölçüm: `node .claude/hooks/doluluk.mjs --goster`.

### Arka bölme fotoğrafları (2026-12-23, bitti)

- Sahip, arka sac sökülüyken çekilmiş 6 fotoğraf verdi: kökte `FOTO_20261223_16`–`21` (repoya girmez). İstek: "Makinede eklemen ya da çıkarman gereken şeyler varsa yap."
- **Okunanlar (arkadan bakış; sol taraf +X):**
  - Kule 1 eksen sırası modeldekinin tersi: **altta X1** (derinlik; iki ray gövde kaidesinde, servo arkada, eşiği aşıp dışarı taşar), **üstte Z1** (geniş döküm araba üstünde boyuna raylar; servo **-X**, yani ayna tarafında), onun üstünde pencereli döküm kolon, Y1 motoru kolonun tepesinde.
  - Kolon: geniş taban, yukarı doğru daralan omuz, raflı ve oval pencereli arka yüz, eğik çatı.
  - Arabanın iki ucunda siyah sac taşıyıcı çerçeve (merdiven biçimli yan levha, üçgen payandalar, iki yatay kiriş) paslanmaz iç duvarı taşır.
  - 5 çıkışlı yağ dağıtıcı kolon tabanının arka yüzünde, düşey. İnce siyah yağ hatları.
  - Üç kalın siyah spiral kılıf, iki kelepçeli tahliye hortumu, arka eşik boyunca kahverengi telli emiş hortumu, iki yanda beyaz talaş tepsisi, tavanda paslanmaz katlı saclar.
  - Arka yüz üç bölüm: siyah pano kapısı (ana şalter **bu kapıda**; menteşeler ortada, iki kilitli kulp dış kenarda), ortada sökülen geniş panjurlu sac, solda (-X) yağlama pompalı dar siyah kapak. Çerçeve beyaz.
  - Hidrolik ünite sandığı pano altında, yerde, arkadan çekilen kulplu kutu. Modelde yanlışlıkla arka sol içerideydi.
  - Chiller pano ile açıklığın arasında, regülatör arka sol köşenin (-X) arkasında durur.
- **Yapılan (`main`de ve yayında):** yeni modül `src/cad-assets/parts/arka.ts`; `tower1.ts`, `base.ts`, `enclosure.ts`, `periph.ts` yeniden düzenlendi; hareketli arka hortumlar `machine-view.ts` `arkaHortum()`; ara duvar düğümü `t1p` = Z1/2; `parts.ts` kapalı kabinde `arka` grubunu da çizmez. Ders metinleri (`genel`, `kule`) ve `docs/DENETIM.md` güncellendi. 1849 parça, 851 bağlantı elemanı. Birim 96/96.
- **Doğrulanan (b5848fa kodu):** `npx tsc --noEmit` temiz, birim 96/96, tarayıcı 62/62. Arka ve ön iç görünüm, kapalı arka yüz, ana şalter, hidrolik sandık ve yağ gözü ekran görüntüsüyle fotoğraflara karşılaştırıldı.
- Performans 3/3: 54,1–57,9 kare/s, p95 en çok 22,4 ms, en uzun kare 31,8 ms. X1 ve Z1 strok sonunda ekran görüntüsünde çarpışma yok; hesapla en dar aralık 8 mm. Gerçek tablette denenmedi.
- **Hatalar ve çözümleri:** `arka2` sacında 220 delik derleyiciyi `ERR_WORKER_OUT_OF_MEMORY` ile düşürdü, panjur ayrı geometriye alındı. Ekran görüntüsünde kule görünmüyordu; neden, kabin kapalıyken iç parçaları çizmeyen kural (`store.shut`). Görüntü betiği artık sacı `lab.asm.off` ile sökülmüş sayar.
- Rapora girecek uyarılar: fotoğraflarda X1 vidalı mil yatağında ve ray cıvatalarında pas, kızak tepsilerinde yoğun talaş, kolon ve duvarda bor yağı akma izi var; eşik önünde zeminde birikinti görülüyor.
- Uyarı: yüzlerce deliği tek sacda kesmek varlık derleyicisinin belleğini taşırır. Panjur bölgesi bu yüzden ayrı ve ortak geometridir (`panjurkume`).
- Kararlar: `t1x` düğümü `makine`ye, `t1z` `t1x`e, `t1y` `t1z`ye bağlanır. Ölçüler VARSAYIM, biçim ve dizilim FOTO.

### Gerçek fotoğraflara göre düzeltme (2026-12-23, bitti)

- Kaynak: sahibin 15 fotoğrafı, kökte `FOTO_20261223_01`–`15` (repoya girmez). Gözlemler ve etiket metinleri: `uretici-belgeleri/notlar/5-sahibin-fotograflari.md`. Karşılaştırma tablosu: `docs/DENETIM.md`, "Kabin içi fotoğraf denetimi".
- Yapılanlar: iki kule yeniden kuruldu, 18 yuva; kabin (bakır borular, LED pencere, parça oluğu, hortumlar, teleskopik kapaklar); etiketler gerçek metinleriyle; çalışan ana şalter; iki kanallı Monitor sayfası; el çarkı; yağlama değerleri; MDI seçili kanalda çalışır.
- **Verilen kararlar (fotoğraflar büyütülerek ölçüldü):**
  - Kule 1 ekseni değişmez: X1 derinlik, Y1 dikeydir (strok 385 yalnız dikeye uyar). Nottaki "X1 dikey" ifadesi yanlıştı. Yalnız dizilim değişir: canlı kutu üstte, torna bloğu altta, motor kutunun üstünde dik.
  - Oran ölçümü: radyal aralık 54, alt radyal ile üst kater arası 87, kater aralığı 34 mm. Toplam 3×54 + 87 + 4×34 = 162 + 87 + 136 = 385, strokla aynı.
  - Torna bloğunda **5 kater** var. Beşinci yuva T18 oldu; T1–T17 kaymadı. Gerçek numaralar bilinmiyor (gerçek programda `T3636` ve `T11` geçiyor), sahibine sorulacak.
  - Kule 2: `t2x` düğümü dünya Y yönünde hareket eder, istasyonlar `o[1]` ile dizilir. Etkilenen yerler: `machine.ts` (`tip`, `aligned`, `crash`), `machine-view.ts` kesme noktası, `tools.ts`, `lab.ts` `NODE`, "1–17" ve "17 yuva" yazıları.
  - Parça kimlikleri korunur: `kater`, `canlikutu`, `cmotor`, `k1koruk`, `k2koruk`, `delikblok`.
  - Sıra: istasyonlar + kuleler + `machine.ts` + görünüm, `npm run assets`, tip denetimi, iş/arıza testleri, `scripts/shot.ts` ile fotoğraf karşılaştırması; sonra kabin, etiket, panel.
- **Sahibine sorulacak:** takım ofseti sayfasının fotoğrafı (gerçek T numarası hangi yuvada), ana şalterin yeri, yağlama göstergesindeki 50 değeri (etiket 30 dakika der), bakır borulardan hangisinin hava taşıdığı.
- Vite aynı proje için ikinci `preview` açtırmaz (`vite:command-lock`). Önce eskisi kapatılır.
- Ekran sayfalarını topluca görmek için: dev sunucusunda `/src/cnc-core/sim.ts` ve `/src/ui-hud/panel2d.ts` içe aktarılır, her sayfa `drawOps` ile bir tuvale çizilir.

### Üreticiden istenecekler listesi (2026-12-23, bitti)

- İstek: site gözden geçirilsin, üretici görüşmesi için ayrıntılı ihtiyaç listesi PDF olarak verilsin. İlk sürüm (7 sayfa, 43 kalem) verildi: `uretici-belgeleri/ihtiyac-listesi/` (repoya girmez).
- Sahibi listenin sitenin üç bölümüne göre analizle hazırlanmasını istedi. İlk sürüm parça kaynağı sayımına ve koddaki varsayımlara dayanıyordu; bölüm bölüm inceleme yapılmamıştı.
- Yapılan: üç bölüm ayrı incelenir, çıkan eksikler PDF'e bölüm bölüm eklenir. PDF kaynağı aynı klasörde `ihtiyac.py` (HTML üretir) ve `pdf2.mjs` (PDF basar; içindeki `S` klasörü geçici klasördür, HTML oraya yazılır).
- İkinci sürüm verildi: 9 sayfa, 49 kalem (27 tanesi öncelik 1), üç bölümün analizi içinde. Bulgular: `uretici-belgeleri/ihtiyac-listesi/bolum-analizi.md`.
- Sıradaki: üreticiden gelen belgeleri bu listenin kodlarına göre işle. Analizde bulunan site hataları (ders cümleleri, GG30/GGG40, `acili` dersindeki M14) sahibine bildirildi, düzeltilmedi.
- Sitede bulunan eski cümle: `genel` dersinde "Kabin içi fotoğrafla doğrulanmadı" artık yanlış; sahibine bildirildi, değiştirilmedi.

## Bulunan ve düzeltilen hatalar

- `Stage.frame`: kare içinde `dirty()` çağrılınca döngü iki kez sıraya giriyordu ve katlanıyordu; iç bakışta 2–4 s donma yapıyordu.
- Piksel başına karma gürültüsü 3B dokuya taşındı; hayalet parçalar ışık hesabı yapmadan çıkıyor; dış kabuk önce, zemin en son çiziliyor.
- Uyarlamalı çözünürlük: hareket sürerken GPU süresi ölçülür, durunca tam çözünürlük çizilir (`Stage.learn`, `settle`).
- Makine boşken kare çizilmez (`MachineView.apply` imza karşılaştırır).
- T.H.OUT bir basışta güvenli konuma kadar sürer. Arıza kurtarmada iki kule de çekilmelidir; Kule 2 delikte kalırsa sürülen çubuk ona çarpar.
- Rehberde "Benim yerime yap" çift tıklanınca acil duruş geri basılıyordu.

### Red-team turunda bulunanlar

- Duran sahnede sürükleme başlayınca bazen 130–460 ms takılıyordu. Süre Chrome'un `Present` çağrısında geçiyordu; tetikleyen, boşta hiç kare sunulmamasıydı. Boş bir WebGL sayfasında da aynı: duraklayan çizim 20'de 5, sürekli çizim 20'de 0. Çözüm `Stage.warm`: 2 piksellik CSS canlandırması, son girdiden 60 s sonra durur. Uygulamada 10'da 5'ten 20'de 0'a indi. Saniyede 4 kez sahne çizmek işe yaramadı (20'de 14). 60 s'den uzun boşluktan sonraki ilk dokunuş ölçülmedi.
- Stok ağı ve bütün hortumlar ters sarılıydı; ekranda içleri görünüyordu. `ag.test.ts` ve `sarim.test.ts` bunu yakalar.
- Besleyici rayları boyuna çizilmişti; fotoğrafta enine. Yeniden modellendi, yana çekme ve kilit çalışır.
- Gazlı amortisörün mili kapak açılınca gövdeden çıkıyordu. Bağlantı noktaları 266–481 mm boya göre yeniden seçildi.
- El kumandası yazıları yüzeyin 17 mm önünde duruyordu. Beyaz levhalarda `polygonOffset` kapalıdır; açılırsa tuşları örter.
- Uyarı levhaları, Robust logosu, kapı kulpu, hava şartlandırıcı, regülatör göstergeleri ve yağlama etiketi fotoğraftan yeniden yapıldı.
- Denetim tablosu kodla karşılaştırıldı: 173E pens seçimi, ER25 pens seçimi, yedek raf ve çalışan 45° kafa yazılıydı ama kodda yoktu. Dördü de yapıldı (`sartname.test.ts`, `sartname.spec.ts`).
- Torna ucu 4 ms'de profil aralığının (0,05 mm) yarısı kadar ilerliyor ve örneklerin üstünden atlıyordu; finiş yüzeyde yarıçapta 0,03 mm'ye varan basamak kalıyordu. `Stock.turn` artık iki adım arasını süpürür (`yuzey.test.ts`).
- Reddedilen takım takma işlemi takımı eski yuvasından siliyordu. Denetimler artık önce yapılır, formdaki seçim de korunur.
- Torna izi halkaları altıköşe düzlüklerinde de çıkıyordu. `mesh.ts` tornalanmamış hücrede normal boyunu 0,5 verir, gölgelendirici halkayı orada çizmez.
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

- `src/assembly-engine/graph.ts`: söküm grafiği ve iş emirleri. `lab.ts`: seçim, animasyon, kesit, patlatma. `spares.ts`: yedek raf.
- `src/cnc-core/sim.ts` worker içinde çalışır; `client.ts` ana iş parçacığı tarafıdır.
- `src/scene/machine-view.ts`: anlık görüntüyü 3B sahneye uygular. `labels.ts`: pano yazıları ve ekranlar.
- `src/ui-hud/shell.ts`: bölümler, kısayollar, 3B girdi. `section1/2/3.ts`, `dock.ts` (2B pano), `guide.ts` (rehber).
- `src/academy-tr/lessons.ts` ve `tasks.ts`: müfredat ve görevler.

## Sol yan ve fener mili arkası (FOTO 22–28, 2026-12-23, bitti)

Fotoğraflar kökte `FOTO_20261223_22`–`28` (git dışı). Fotoğraftan çıkan farklar ve hedef ölçüler (mm):

- Fener mili kutusu: siyah, 6 kaburgalı, üst köşeleri pahlı döküm. `HEAD.x0` -760 yerine -600. Arka sıra (sağdan sola): arka kapak, enkoder halkası ve okuma kafası, dişli kasnak ile triger kayış, fren diski (üstünde kırmızı kaliper, yarıklı braketle kutunun üstüne bağlı), siyah ara flanş, çelik silindir, kanatlı alüminyum dağıtıcı, kare sızıntı toplama kutusu, kapı deliğinden dışarı çıkan çekme borusu (`TUBE_X` = -1085; `GATE.boru` buradan okunur).
- Motor: milin tam altında (y 690, z 350), kayışın SOL tarafında, arkası kapıyı geçip panjurlu kutuya girer. Kayış muhafazası yok, kaldırılacak.
- `solkapi2` tabana kadar iner (y 345–1637), `solalt` yalnız `solkapi1` altında kalır. Panjurlu kutu 390 x 420 ve kapıya bağlı. Alt menteşe y 975.
- `arkayan1` z 140'a kadar uzar; `bolmearka` sacı (z 140, x -640..-302) mil bölmesini kule bölmesinden ayırır. Arka bölmenin sol yüzünde ikinci 4V210 valf var; hortumu kalın siyah bor yağı hortumuyla birlikte iç duvardaki meme bloğuna gider.
- Yakalayıcı: AirTAC silindir, iki sensör, iki kılavuz mil. Dış yandaki 4V210-08 valfin iki çıkışı geçiş rakorlarından bu silindire gider.
- Dış hava göstergesi yaklaşık 0,48 MPa okuyor (site 6 bar diyor).
- Testler: birim 96/96; tarayıcı 62 testin 61'i ilk turda geçti, düşen not denetimi `pk.flans` notu eklenince geçti; hız 53,6–58 kare/s, en uzun kare 39,2 ms. Gerçek tablette denenmedi.
- Kule 1 strok sonlarında ağ kesişimi hesabıyla çakışma yok. 3B hava göstergesinin ibresi (`pn.gosterge.i`, düğüm `n.hava`) arayüzdeki hava ayarını izler; valf hattı ayarı olan 4,8 barda durur.
- Diğer: hava tabancası, konveyör geçiş flanşı, kırmızı rocker, büyük konveyör motor kutusu, kumandada MANUAL LED'i mavi.

## Hava göstergesi ve ihtiyaç listesi (2026-12-23, bitti)

- Dış hava göstergesinin ibresi artık ayrı parça: `periph.ts` `pn.gosterge.i`, `machine-view.ts` `n.hava`. Açı `(min(air, 4.8) - 5) * 27` derece. `kontrol.spec.ts` içinde testi var. Model 1925 parça. Tarayıcı testleri 63/63.
- İhtiyaç listesi yenilendi (git dışı, `uretici-belgeleri/ihtiyac-listesi/`): 9 sayfa, 51 madde. Yeni maddeler M14 (fener mili freni) ve M15 (arka bölme sızdırmazlığı); M3, M8, H2, H4, H5, C1 genişledi. Önceki sürüm `ihtiyac-v2.py`.
- PDF üretimi: `python ihtiyac.py <scratchpad>/kota/ihtiyac.html`, sonra `node pdf2.mjs`. Sayılar elle yazılıdır; model değişirse yeniden sayılmalı.
- Önceki turun hataları: panjur kutusu Robust ekranına giriyordu (ekran 40 mm sola alındı); kaliper kayışa değiyordu (ayakları daraltıldı); hortumlar iskelet dikmesine giriyordu (dikme z 640'tan 585'e alındı); `pk.flans` notsuzdu.

## Metin çelişkileri giderildi (2026-12-23)

- 13 konu düzeltildi; liste `docs/DENETIM.md` son bölümünde. Sayısal tek davranış değişikliği: sistem basıncının başlangıcı 32 yerine 30 bar (`machine.ts`, `sim.ts`).
- `academy.test.ts` içine iki test eklendi: ders kodları ve sınırları simülatörle aynı mı; `M01` duruşunda STOP, kapı ve Cycle Start sırası çalışıyor mu. Birim testleri 98/98.
- İhtiyaç listesi PDF'inde bu konuları anlatan 5 satır yenilendi.
- Açık: sistem basıncı pens basıncının altına indirilince pens göstergesi düşmüyor (`machine.ts`, `pt = setPress`). `M98 P9001`, `T3636` ve `$2` içinde `T11` üretici bilgisi bekliyor.

## Kona M28-12 işi (2026-12-23, bitti)

İstek: çizim fotoğrafındaki kona APEX'te işlensin; teknik çizim bölümünde hem fotoğraf hem kendi çizimimiz görünsün. Sahibi, fotoğrafta firma, müşteri, kod, resim numarası ve kişi adlarının kapatılmasını seçti. Bu adlar hiçbir dosyaya, başlığa ya da commit mesajına yazılmaz.

- İş: `kona`, `O8000`, çubuk Ø25 pirinç (CW603N/607N/608N), boy 14, el yazısı notlar: 350 adet, 60 sn, net 18 g. Burun (küçük uç) dışarıda işlenir; Ø18 iç kanala yalnız Ø12,2 delikten girilebilir.
- Dış profil (s = burun alnından, çap): 0/13,1; 2,612/14,5; 3,932/14,5; 5,425/13,7; 6/13,7 (R0,3); 6/24,04; 10/21,9; kanal 11,8–13,3 Ø21,4 (R0,2); 13,8/21,9; 14/21,5.
- İç profil: 0/12,2; 6,298/12,2; 7,65/18; 10/18 (iki köşe R0,3); 10/13,2; 10,5/12,2; 13/12,2; 13,346/11; 14/11. 10,5–13 arası çap resimde yazılı değil; ölçekten Ø12,2 alındı.
- Tırtıl: 8 kanal, dip Ø12,6, uç R0,08, buruna bakan yan 7° (dikten), aynaya bakan yan 37° (eksenden). Başlangıçlar 0,5; 1,02; 1,54; 2,06; 3,56; 4,08; 4,60; 5,12.
- Hesaplanan hacim 2022 mm³, 8,5 g/cm³ ile 17,2 g (not 18 g).
- Yeni takımlar: `vbmt2` (R0,2), `kanal15`, `m11`, `ickanal`, `icprofil`. Takım arabası 12 sütun.
- Dosyalar: `programs.ts` (iş), `stock.ts` (`kose`, `tirtil`), `machine.ts` (`govdeSigmaz`), `gauge.ts` (konum, açı, tırtıl ölçüleri), `ui-hud/kona-resim.ts` (teknik çizim), `ui-hud/resim-ac.ts` (iki resim ve büyük pencere), `public/resim/kona-cizim.jpg` (kapatılmış fotoğraf). Ders `resim`, rehber `is-kona`, yeni görünüş `kule2`.
- Sonuç: 23 ölçünün hepsi toleransta, çevrim 50,3 s (ilk parça 55,4 s), profil sapması en çok 0,0024 mm.
- Model 1939 parça oldu (5 yeni takım). İhtiyaç listesi PDF'lerindeki 1925 sayısı değişmedi.
- Test notu: betikte görünüş `s2.look()` ile açılmalı. `app.go()` röntgeni açmaz ve kapalı kabinde iç parçalar çizilmez.

- Testler: birim 102/102, tarayıcı 67/67, hız 3/3 (54,0–58,1 kare/s, 100 ms üstü duraklama yok). Sonradan eklenen `Kule 2` düğmesi ve dik tablet araç çubuğu için `resim` ve `tablet` testleri yeniden çalıştı: 12/12. Gerçek tablette denenmedi.
- Hatalar: `is-kona` derste yoktu (eklendi); `raykilidi` yalnız tarayıcı testleriyle aynı anda çalışınca zaman aşımına uğradı; `VIEWS` kaydı düğme oluşturmaz, liste `section2.ts` içinde elle yazılıdır; dik tablette `×10` düğmesi taşıyordu (araç çubuğu aralığı daraltıldı).
- Bilinen, dokunulmadı: `Takım ucu` ve `İç bölge` görünüşlerinde Kule 2 çalışırken kolon parçayı kapatır; öteki işlerin rehberleri bu görünüşleri kullanır.

## Sıradaki adım

1. Sahibinden makinedeki `Pr3201` değerini öğren; 1 değilse `Machine.gtype` varsayılanını değiştir.
2. `docs/DENETIM.md` bölüm 8, 9 ve 10'daki sorulara makine sahibinden gelen yanıtları işle.
3. Gerçek tablette ve başka bir ekran kartında kare hızını ve sürükleme başlangıcını ölç. Şimdiye kadar yalnız masaüstü tarayıcıda tablet boyutu denendi.

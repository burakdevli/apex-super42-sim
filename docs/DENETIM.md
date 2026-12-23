# APEX SUPER42 — Birleşik Mühendislik Denetimi

Kaynak: çalışma klasöründeki fotoğraflar, repo listesi PDF'i ve Syntec kılavuzları (torna kullanım, torna programlama, CNC alarm, sürücü alarm, sistem verisi). Kılavuzlar telif nedeniyle repoya girmez; yalnız numara ve kurallar özetlenir. Fotoğraflar repoda yer almaz (ticari yazışma, seri numarası ve müşteri antedi içerir).

Her bilginin kaynağı etiketlidir:

| Etiket | Anlamı |
|---|---|
| **FOTO** | Fotoğrafta doğrudan görülüyor |
| **FÖY** | Makinenin "EK 1" özellik tablosunda yazıyor |
| **YAZIŞMA** | Fotoğraflanan şartname yazışmasında yazıyor |
| **RESİM** | Numune parça teknik resminde yazıyor |
| **ÜRETİCİ** | Üretici dokümanından doğrulandı |
| **VARSAYIM** | Kaynak yok, mühendislik kararı. Düzeltilebilir. |

## 1. Makine özellikleri (FÖY)

| Özellik | Değer |
|---|---|
| Model | APEX SUPER42 |
| Kontrol ünitesi / motor / sürücü | Syntec 22TB / Syntec / Syntec |
| Maksimum çevirme çapı | 400 mm |
| Maksimum fener mili devri | 5000 dev/dak |
| Maksimum tornalama boyu | 160 mm |
| Maksimum çubuk çapı | 42 mm |
| Hidrolik ayna | 6" |
| Fener mili normu | A2-5 |
| Pens sistemi | 173E |
| Fener mili delik çapı | 45 mm |
| Fener mili motoru | 7,5 kW |
| Kule 1 motorları | Y 2,4 kW · X 2,4 kW · Z 2,4 kW |
| Kule 2 motorları | Y yok · X 2,4 kW · Z 2,4 kW |
| Kule 1 strokları | Y 385 · X 225 · Z 235 mm |
| Kule 2 strokları | Y yok · X 220 · Z 350 mm |
| Eksen hızları | 25 m/dk |
| Canlı takım motoru | 2,4 kW |
| Canlı takım | 4+4 / ER25 |
| Lineer kızak / vidalı mil | 35 mm (Hiwin / Hiwin) |
| Rulmanlar | NSK |
| Tornalama takımı | 4 adet, 20 mm |
| Delik tornalama takımı | 5 adet, 25 mm |
| Ağırlık | 4500 kg |
| Ölçüler (LxWxH) | 3785 x 1980 x 2210 mm |

Föyde strok satırlarının ikinci grubu da "Kule 1" yazıyor. Y ekseni "-" olduğu ve motor tablosuyla örtüştüğü için ikinci grup **Kule 2** kabul edildi.

**Sonuç:** Bu makinede döner taret (indexli disk kule) yok. "Magazin", iki lineer takım kulesindeki sabit takım yuvalarıdır. Föy 17 yuva sayar (4 torna + 4+4 canlı + 5 delik); sahibinin 23.12.2026 kabin içi fotoğraflarında torna bloğunda **5 kater** takılıdır. Simülatör 18 yuva kullanır.

## 2. Şartname notları (YAZIŞMA)

| # | İstek | Simülasyondaki karşılığı |
|---|---|---|
| Y1 | Pens ayna, 173E / A2-5 | Pens, çekme borusu ve A2-5 burun modeli. Takımlar sekmesinde 173E pens çapı ve kesiti seçilir. Uymayan pens çubuğu geçirmez veya tutmaz: MLC-216, kök neden görünümü ve kurtarma sırası |
| Y2 | ER25 pens takımı | Canlı takım takarken ER25 pens seçilir. Pens sap çapını sıkmıyorsa takma reddedilir |
| Y3 | Takım tutucular | 20 mm kater ve Ø25 delik tutucuları |
| Y4 | Canlı takım rulman, dişli, mil için en az 5'er yedek | Takım arabasının orta rafında üç kutuda beşer rulman, dişli ve mil. Sökülen parça yedeğiyle değişir, raf eksilir, sipariş rafı tamamlar |
| Y5 | Etkin kabin içi soğutma | Bor yağı ve hava soğutma, fener mili yağı chiller'ı, yağ buharı emişi |
| Y6 | 24 saat çalışmaya uygun elektrik panosu soğutması | Çalışan pano kliması, canlı termostat, 50 °C üstünde MLC-131 alarmı ve rehberli görev |
| Y7 | Parça yüzeyine zarar vermeyen konveyörlü parça yakalama | Yumuşak yüzeyli yakalayıcı ve yeşil bantlı parça konveyörü |
| Y8 | Bor yağı ve hava ile soğutma, ikisi de | Soğutma seçimi: bor yağı / hava |
| Y9 | Test parçaları: 1 pirinç, 1 adet 304 veya 316 paslanmaz | Rehberli işleme görevleri |
| Y10 | Opsiyon: Kule 1 canlı takım kutusuna 45° sabit veya ayarlanabilir açılı işleme ve diş çekme ünitesi | Takılıp sökülebilen 45° kafa, matkap ve kılavuz ucuyla. O7000 işi 45° yağ deliğini deler ve M6 × 1 diş çeker |

Y10 aynı zamanda **canlı takım kutusunun Kule 1'de olduğunu** kanıtlar.

## 3. Syntec 22TB (FOTO)

- Ekranın altı: `◀ F1 F2 F3 F4 F5 F6 F7 F8 ▶`. Ekranın solunda kapaklı bölme var.
- Fonksiyon tuşları: `POS/APP`, `PROG/FILE`, `OFFSET/SETTING`, `MONITOR`, `HELP`, `RESET`.

| | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| 1 | O / A | N / B | G / C | 7 / % | 8 / @ | 9 / # |
| 2 | X / U | Y / V | Z / W | 4 / $ | 5 / : | 6 / = |
| 3 | F / E | D / L | H / [ | 1 / ] | 2 / < | 3 / > |
| 4 | M / I | S / J | T / K | - / + | 0 / \ | . / , |
| 5 | P / ( | Q / ) | R / & | / / * | ; / _ | ENTER |
| 6 | PgUp | ← | ↑ | → | SPACE | BACKSPACE |
| 7 | PgDn | | ↓ | | SHIFT | HOME/END |

`5` ve `8` tuşlarının ikincil karakterleri fotoğrafta soluk; `:` ve `@` olarak okundu.

### 3b. Syntec 22TB arayüz davranışı (ÜRETİCİ: Serial Bus Lathe Operation Manual, 22TB kapsamda)

Belge telifli olduğu için repoda yok. Aşağıdaki özet davranışı tarif eder.

**Menü ağacı (8 tuşlu torna sürümü)**

| Ana tuş | Alt tuşlar |
|---|---|
| F1 Coord. | F1 Switch Coordinate · F2 Half Coordinate · F3 Zero Rel. Coord. · F4 Zero All Rel. Coord. |
| F2 Program | F1 Execute · F2 Delete Line · F3 Search/Replace · F4 CanCycle · F5 Block Copy · F6 Teach · F7 Simulation · F8 File Manager · ▶ F1 Goto Line |
| F3 Offset/Setting | F1 Tool Wear Set · F2 Tool Length Set · F3 Tool Nose Set · F4 User Param. · F5 Working Shift · F6 Workpiece Coord. |
| F4 Monitor | F1 Edit · F2 Simulation Switch · F3 MDI Input · F4 Param. Set · F5 Tool Wear Set · F7 Work Record · F8 Clear Accum. Cycle Time · ▶ F1 Graph Adjust · F2 Set Shift Angle (Sahibin makinesinde AUTO modunda F2, F3 ve F6 boştur; bkz. kabin içi fotoğraf denetimi) |
| F5 Maintain | F1 Alarm · F2 Set Kernel Server · F3 Fast Diag. · F4 PLC Param. · F5 Sys. Setting · F6 Backup Sys. · F8 Use Time Setting · ▶ F1 Login · F2 Logout · F3 Forget Password · F4 Authority Mgt. · F5 Reset Password · F8 About |
| F6–F8 | My Favor (kullanıcı tanımlı kısayol) |

Alt menüler: Search/Replace (Find Next, Replace, Replace All) · CanCycle (Insert, Edit) · Block Copy (Start Line, End Line, Cut, Copy, Paste) · Teach (Rapid, Line Cut, Arc Cut, Cancel Arc Middle Point, Point) · Simulation (Step, Undo Step, Continue, Zoom, Graph Reset/Setting) · File Manager (New, Copy, Delete, Transfer, Execute, Select DNC, Folder Manager) · Workpiece Coord. (Apply Machine Coordinate, Apply Incrementally, Incremental Input) · Alarm (Pending, History, Save).

**Ekran çerçevesi:** üstte iş parçası koordinatı, dosya adı ve N/L no, ekran adı, tarih, saat, kullanıcı. Altta veri girişi, ipucu, durum, mod, alarm, menü çubuğu.

**Sistem durumları**

| Durum | Koşul |
|---|---|
| Not Ready | E-stop basılı veya ciddi alarm |
| Ready | E-stop serbest ve alarm yok; diğer durumlardan RESET ile |
| Busy | Cycle Start ile program çalışıyor |
| FeedHold | Busy iken Feed Hold. Fener mili dönmeye devam eder |
| B-Stop | M00 veya tek blok sonu. Fener mili dönmeye devam eder |

**Davranış kuralları**
- Açılıştan sonra HOME yapılmadan AUTO program çalışmaz. Yazılım strok koruması HOME sonrası devrededir. Aynı anda en fazla 3 eksen HOME yapar.
- JOG hızı ilerleme anahtarıyla, RAPID JOG hızı G00 anahtarıyla değişir.
- INC JOG ve MPG adımı ortaktır: X1 = 0,001 · X10 = 0,010 · X100 = 0,100 mm. Bu makinede ayrıca X250 var (0,250 mm).
- MPG SIM: AUTO seç, MPG SIM aç, Cycle Start. Çark saat yönünde programı ileri, ters yönde geri yürütür. Çark durunca makine durur.
- OPT.STOP: M01'de FeedHold durumuna geçer. OPT.SKIP: `/` ile başlayan bloğu atlar.
- Aşınma işleme sırasında değişebilir, **bir sonraki T kodunda** geçerli olur. Boy ofseti işleme sırasında değiştirilemez.
- Gerçek takım boyu = boy + aşınma. Aşınma artışı en fazla 1,000 mm (Pr3245).
- Boy girişi: `A` mutlak, `I` artımlı, `X..`/`Z..` öğretme. Öğretme aşınmayı sıfırlar.
- Hedef parça adedine ulaşınca B-Stop durumuna geçer.
- Çift kanal: program `$1` ve `$2` bölümlerinden oluşur. Etkin kanal sarı ile gösterilir.

**Belgede olmayanlar:** makine üreticisinin PLC tuşları. G kodu ve alarm listeleri aşağıdaki belgelerden geldi.

### 3c. G kodu tipi ve program kuralları (ÜRETİCİ: Syntec Lathe Programming Manual, CNC Alarm Manual)

Syntec tornada kod tablosunu `Pr3201` seçer: 0 freze, **1 Tip C**, **2 Tip A**, **3 Tip B**. Kılavuzdaki bütün örnek programlar Tip C'dir. Bu makinenin gerçek değeri fotoğraflardan okunmuyor.

| İş | C | A | B |
|---|---|---|---|
| Basit çevrim: boyuna / diş / alın | G20 / G21 / G24 | G90 / G92 / G94 | G77 / G78 / G79 |
| Tek paso diş | G33 | G32 | G33 |
| İnç / metrik | G70 / G71 | G20 / G21 | G20 / G21 |
| Finiş, kaba, alın kaba, profil | G72, G73, G74, G75 | G70, G71, G72, G73 | G70, G71, G72, G73 |
| Z gaga, X kanal, çok pasolu diş | G76, G77, G78 | G74, G75, G76 | G74, G75, G76 |
| Azami devir | G92 S | G50 S | G92 S |
| mm/dak, mm/dev | G94, G95 | G98, G99 | G94, G95 |
| Delik çevriminde dönüş | G98 başlangıç, G99 R | yok | G98, G99 |

- **Ondalık:** noktalı değer mm veya saniye; noktasız değer en küçük birim (0,001 mm, ms). `X20` = 0,020 mm. `G95 F150` = 0,150 mm/dev. `G94 F150` = 150 mm/dak. Diş açmada (G33, G21, G78) noktasız `F` birimi 0,0001 mm/dev: `F15000` = 1,5 mm hatve. Kılavuzda (G84, G88) noktasız `F` için ayrı tablo yok; 0,001 mm/dev kabul edildi.
- **Delik çevrimi:** R, başlangıç seviyesinden R seviyesine uzaklıktır. Q yoksa tek dalış. `|R|` delik boyunu aşarsa MAR-011, dip verilmezse MAR-012. G84/G88'de F hatvedir.
- **G73 kaba:** X ve Z tek yönde ilerlemezse MAR-002, başlangıç çapı küçükse MAR-005, Q satırı yoksa COR-010.
- **Çift kanal:** `$1` M30, `$2` M99 ile biter. Kanallar `G04.1 P` ile, aynı sayıda ve artan sırada buluşur; uyuşmazsa COR-137. İkinci mil M63/M64/M65.
- Alt program en çok 16 kat; M99 yoksa COR-019, dosya yoksa COR-002.
- Alarm grupları: OP, MOT, SPD, COM, COR, MAR numaraları alarm kılavuzundaki anlamlarıyla kullanılır (`src/spec/alarms.ts`; `gkod.test.ts` katalogda olmayan numarayı reddeder). MLC 049–055 standart listedir, gerisini makine üreticisi yazar.
- Sürücü alarmları (Driver Alarm Manual, tümleşik sürücü | ilk nesil): AL-100 | AL-10 IGBT ısısı, AL-101 | AL-72 sürücü yükü, AL-200 | AL-11 motor ısısı, AL-202 | AL-16 motor yükü, AL-203 | AL-31 tork, AL-521 | AL-1F konum sapması. Makinedeki sürücü modeli bilinmiyor.

**Simülatörün işlemediği Syntec kodları** (COR-100 ile açıkça bildirilir): G07.1, G10, G12.1/G13.1, G30, G31, G51.2, G52, G53, G59.1–G59.9, G65–G67, inç birim, alın kaba, profil tekrar, G85/G89, cepli (Tip II) kaba, konik basit çevrim, konik ve çok ağızlı diş, G91 ile çevrim, G92 ile koordinat atama, G17/G19 düzleminde yay.

## 4. Syntec ST4022T (FOTO)

**Döner seçiciler**
- İlerleme %: 0–150, 10'ar adım
- Fener mili %: 50–120, 10'ar adım
- Rapid / MPG çarpanı: `X1·F0`, `X10·25`, `X100·50`, `X250·100`

**Sol üst blok:** `MPG SIM`, `SBK`, `OPT.SKIP`, `OPT.STOP` / `CW`, `STOP`, `CCW`, `SP.M19` / `APF`, `BFC`, `CONT`, `F2`

**Sol alt blok:** `Y↑`, `X↑`, `C⊂`, `F3` / `Z←`, `RAPID`, `Z→`, `F4` / `Y↓`, `X↓`, `C⊃`, `F5`

**Sağ üst blok:** `AUTO`, `MDI`, `HOME` / `JOG`, `INC JOG`, `MPG` / `A`, `B`, `F1`

**Sağ alt blok:** `CW` (magazin simgesi), `CHIP CW`, `CHIP CCW` / `T.H.IN`, `T.H.INC`, `T.H.OUT` / `CLAMP`, `COOLANT`, `LIGHT 1`

**Diğer:** MPG el çarkı (100 bölüntü), `I` ve `O` kontrol gücü butonları, anahtarlı şalter `O/I`, beyaz ışıklı `I` butonu, şeffaf kapaklı `O` butonu, EMERGENCY STOP.

Fotoğraf anında yanan LED'ler: `CW`, `BFC`, `AUTO`, `CHIP CW`, `CLAMP`.

## 5. Hidrolik göstergeler (FOTO)

İki adet 0–70 bar (0–7 MPa) gliserinli gösterge. Mavi bölge 0–40, sarı 40–50, kırmızı 50–70 bar. İkisi de yaklaşık 28–29 bar gösteriyor; benzetimde ikisi de 30 bardır. Her birinin altında bir ayar kolu var. Hangi göstergenin hangi devre olduğu fotoğrafta yazmıyor.

## 6. Robust 80 çubuk sürücü

**Üretici verisi (ÜRETİCİ, redmakine.com ürün sayfası, broşür ve yerleşim çizimi)**

| Özellik | Değer |
|---|---|
| Tip | Kısa, otomatik magazinli çubuk sürücü |
| Çap | Ø6–80 mm, çap ayarı tam otomatik |
| Malzeme boyu | 150–1500 mm veya 150–1200 mm sürüm; üst sınır fener mili boyu |
| Yükleme | Arka magazin rafı, 650 mm (Ø10 için 65 adet) |
| Torna tipi | Sabit fener milli |
| X eksen hareketi | Ray üzerinde 500 mm |
| Motor | Servo |
| Gövde boyu / taban derinliği | 2300 mm / 1200 mm |
| Çubuk ekseni yüksekliği | 1000–1350 mm ayarlı |
| Taban üstü | 680 mm |

- Malzemenin tamamı fener mili içinde döner. Bu yüzden uzun sürücülerdeki kanal yatağı ve çubuk savrulması burada yoktur.
- V tip kanal kullanılır. Servo konumlama yaptığı için taret veya dayamaya çarpmaz.
- Ürün görsellerinde görülenler: V kanal, kayış tahrikli itici arabası, yuvarlak kılavuz mil, çıkışta fotosel (Baumer), sarı poliüretan kayış kasnağı, kırmızı mandallı ray kilidi, pnömatik şartlandırıcı.
- Delta dokunmatik ekran ana sayfası: el simgesi, tarih, saat, `Pozisyon`, `Tork %`, `Kalan Çubuk` çubuğu, `Parça Boyu`, `Çubuk Çapı`, `Kalan Adet`; alt simgeler: bakım, alarm, reçete, kullanıcı.

**Fotoğraftan (FOTO)**
- Plaka: ROBUST 80, 220 V, 3 faz.
- Açık gri kapak, iki gazlı amortisör, tutamak, siyah iç kapak, sinyal lambası.
- Arkada iki amortisörlü yükleme tablası, ayırıcı saclar, kaldırma kolları.
- Dokunmatik ekran, E-stop, kırmızı-sarı ana şalter, zemin rayı ve kırmızı kilit kolu.
- Zemin rayları gövdeye **enine** durur. Üretici verisindeki "ray üzerinde 500 mm" hareketi yana çekmedir; eksen boyunca değildir. Simülatörde bu hareket ve kilidi çalışır.
- Gazlı amortisörlerin gövdesi kapakta, mili alttadır.
- Kumanda LED'leri: `ALARM`, `CHUCK`, `END OF BAR`, `MANUAL`, `AUTO`.
- Kumanda tuşları: mavi/mor, yeşil (dairesel ok), `▲`, `◀◀`, `▶▶`, `▼`.

Mavi tuş = MANUAL ve yeşil tuş = AUTO kabul edildi (**VARSAYIM**: LED adları ve yeşil tuştaki çevrim oku).

## 7. Çevre üniteleri (FOTO)

| Ünite | Ayrıntı |
|---|---|
| Parça konveyörü | Yeşil bant, paslanmaz tava, ışıklı rocker şalter |
| Pnömatik | 5/2 solenoid valf ve bobin fişi, manometreli regülatör, beyaz dirsek rakor, pirinç geçiş rakorları, Y rakor, siyah çabuk bağlantılar, spiral hava hortumu |
| Talaş konveyörü | Redüktörlü motor, zincir muhafazası, kutu üstünde seçici ve E-stop, tekerlekli talaş arabası |
| Soğutma tankı | Dikey daldırma pompa, küresel vana, hidrolik hortumlar, seviye camı |
| Yağ buharı toplayıcı | "Oil mist purifier collector", esnek hortum, silindirik filtre |
| Pano kliması | Dijital termostat, pano yan yüzünde |
| Yağ soğutucu (chiller) | SET/UP/DOWN/ON-OFF; LED: MODE, COMP, PUMP, ALARM; 5#–10# mil yağı |
| Voltaj regülatörü | 50 kVA servo, çıkış 380 V, 50 Hz, 1-0-2 şalter 100 A. Üç göstergede okunan: giriş 220 / 209 / 210 V, çıkış 226 / 226 / 225 V |
| Yağlama ünitesi | Merkezi kızak yağlama pompası, gösterge, kırmızı dolum kapağı, yeşil başlıklı "MAKİNE YAĞLAMA YAĞI KULLANIMI" etiketi (metni 23.12.2026 fotoğrafından okundu) |
| Sinyal kulesi | Tek kolon, yeşil yandığı görüldü |

**Chiller alarm kodları:** P1 sıvı sensörü kopuk · P2 sıvı sensörü kısa devre · P3 ortam sensörü kopuk · P4 ortam sensörü kısa devre · E01 yağ/alçak basınç · E02 kompresör yüksek basınç · E03 kompresör aşırı yük · E04 faz hatası · EH sıvı seviyesi düşük · EL debi yetersiz · LL sıvı çok soğuk · HH sıvı çok sıcak · E05 kompresör akımı düşük · E06 kompresör akımı yüksek · E07 pompa akımı düşük · E08 pompa akımı yüksek.

**Chiller etiketi:** SET basılı tut → `U-00` → SET ile sıcaklık. `U-01`: 1 sabit sıcaklık, 0 ortam takip. Hava filtresi haftada en az bir kez temizlenir.

## 8. Numune parça: "1/2 İÇ PARÇA" (RESİM)

AISI 303 paslanmaz · ölçek 1:1 · revizyon R-01

| Ölçü | Değer |
|---|---|
| Toplam boy | 22 |
| Sol flanş | Ø17,75 ±0,10 × 2, pah 0,2×45° |
| Boyun | Ø15 × 10 |
| Konik geçiş | 30° |
| Bilezik | Ø17,75 × 1,7 |
| Gövde | Ø17,40 |
| V kanal | dip Ø15, 45° yan yüzeyler, dipte dar düzlük (Detay A) |
| Sağ uç bileziği | Ø17,20 ±0,10 × 1,2 |
| Delik | Ø12 +0,10 / −0,05, boydan boya, pah 0,2×45° |
| Anahtar ağzı | 13,90 ±0,1 karşılıklı iki düzlük |

**Resim ve el yazısı notları**
1. Yıkama var.
2. En ufak yüzey bozukluğunu ustanıza bildirin.
3. Maksimum 15 dakikada bir ölçülere bakılacak.
4. V kanal dibi Ø15 prob cihazı ile ölçülecek. Kumpas girmiyor; kumpasla 15,25 gibi çıkar.
5. Sağ uçta sadece keskin köşe alınacak, kesinlikle fazla pah olmayacak.
6. Tolerans değerlerinin dışına çıkılmayacak.
7. Anahtar ağzı Ø10-R2 freze ile açılacak.

### Resimdeki çelişkiler

| # | Çelişki | Hesap | Karar |
|---|---|---|---|
| Ç1 | Koni başlangıcı bir görünüşte 10,5, diğerinde 10 | 7,5 + 1,7 + 0,794 (koni) = 9,994. Ayrıca 22 − 2 − 10 = 10 | **10** |
| Ç2 | Düzlük genişliği "7" yazıyor | Ø15 üzerinde 13,90 düzlük: 2·√(7,5² − 6,95²) = 5,638 mm. 7 mm için 13,27 gerekir | Toleranslı **13,90** esas; genişlik 5,64 |
| Ç3 | "2,5" ölçü çizgisi sağ uca kadar gidiyor | Ø15 dibe 45° ile inmek için 1,2 + 1,1 = 2,3 mm gerekir. 1,2 bilezik düşülünce 1,3 mm kalır, imkânsız | 2,5 = **kanal genişliği** (1,2 + 0,2 düzlük + 1,1) |
| Ç4 | Düzlük boyu 8 ve 8,10 | Ø10-R2 freze 0,55 mm dalışta en az 2·(3 + √(2² − 1,45²)) = 8,755 mm iz bırakır | Tek dalış, iz boyu **8,755** |

Ç1–Ç4 makine sahibinin onayını bekliyor.

## 9. Fotoğraflarda olmayan bilgiler

- Takım numarası ile yuva eşleşmesi. Gerçek programda `T3636` ($1) ve `T11` ($2) geçer; simülatörün T1–T18 sırası varsayımdır.
- Robust ana sayfası üretici görselinden alındı; alt sayfaları bilinmiyor.
- Makinenin `Pr3201` değeri (G kodu tipi) ve sürücü modeli. Makine ekranından okunur.
- Makine üreticisinin M kodu ve MLC alarm listesi.
- `A`, `B`, `F1–F5`, `APF`, `T.H.*` tuşlarının makineye özel PLC anlamları.
- Uyarı etiketlerinin küçük yazıları 22.12.2026 fotoğraflarında okunmuyordu. 23.12.2026 yakın çekimleriyle okundu ve modele gerçek metinleriyle basıldı (aşağıdaki kabin içi denetimine bakın).
- Talaş ve parça konveyörü dışındaki çevre ünitelerinin alarm sınırları.

## 10. Simülatör varsayımları

| Konu | Varsayım |
|---|---|
| Göstergeler | Üst gösterge ve regülatör pens basıncı, alt gösterge sistem basıncı |
| `A` / `B` | Kanal 1 / kanal 2 seçimi |
| `F1`–`F5` | Mil seçimi, parça yakalayıcı, hava üfleme, yağ buharı emişi, parça konveyörü |
| `T.H.IN` / `INC` / `OUT` | Seçili kuleyi içeri alma, adım, güvenli konum |
| `APF`, `BFC` | Enerji kesilmesinde takım geri çekme, çubuk sürücü bağlantısı |
| Magazin `CW` | Sıradaki takımı seçme |
| M kodları | M03–M05, M10/M11, M19 ve M63–M65 kılavuzdan. M07, M20, M33/M34, M60 (çubuk sür) ve M80/M81 simülatöre özeldir |
| G kodları | `Pr3201` = 1 (Tip C) varsayıldı. Tip A ve B seçilebilir |
| Canlı takım mili | Kılavuzdaki ikinci mil (M63–M65) sayıldı |
| Alarmlar | `MLC-100` ve üstü ile sinyal adresleri simülatöre özeldir |
| Sürücü numarası | Çarpışma AL-521, aşırı yük AL-202, sıcak pano AL-100 ile eşlendi |
| Çubuk | Boy 750 mm; numune için Ø18 AISI 303 |
| Pano sıcaklığı | Klima açıkken 29–34 °C, kapalıyken 58–66 °C'ye gider; MLC-131 50 °C, sürücü alarmı 62 °C |
| Besleyici kayması | Ray kilidi açıkken en çok 7,5 mm |
| Pens boşluğu | Çubuk pensten 0,35 mm'den fazla büyükse girmez, 0,5 mm'den fazla küçükse tutulmaz; pens 0,5 mm adımlı |
| Yedek raf | Yedeklerin takım arabasında durduğu varsayıldı |
| 45° kafa | Takım ucu 59 mm önde ve 37 mm aynaya doğru; ölçüler üretici çiziminden değil |
| 45° delik | Yüzey alanı alt oyuk tutamaz: delik, ağzından radyal görünen çukur olarak işlenir; yağ deliğine açılan eğik kanalın alt yüzü çizilmez. Diş, havşa açılmadığı için ağızda tırtıklı görünür |
| O7000 işi | Gresörlük burcu bu proje için tasarlandı; müşteri parçası değildir |
| Toleransı yazılmamış ölçüler | ±0,10 mm |
| Kesme verileri, bakım süreleri | Genel atölye değerleri |

## Kabin içi fotoğraf denetimi (23.12.2026)

Sahibinin 15 yeni fotoğrafından (kabin içi, net panel, etiketler) okunanlar ve modeldeki karşılığı:

| Konu | Fotoğraf | Simülatör |
|---|---|---|
| Kule 1 dizilimi | Üstte bakır renkli 4+4 canlı kutu ve dik motor muhafazası, altta siyah kater bloğu | Aynı dizilim. Önceki model tersiydi |
| Kule 1 aralıkları | Radyal 70, geçiş 113, kater 44 piksel oranı | 54, 87 ve 34 mm: 3×54 + 87 + 4×34 = 385 mm, föydeki Y stroku |
| Kater sayısı | 5 | 5 (T1–T4 ve T18) |
| Kule 2 | Sağ önde dik kolon, 5 takım alt alta, aynaya bakar | Aynı. X2 artık dikey; önceki modelde yataydı |
| Kule 2 yuva aralığı | Ölçü yok, oran yaklaşık 50–53 mm | 50 mm (VARSAYIM): 4×50 = 200, strok 220 |
| Kapaklar | Dik ve zeminde çatı biçimli teleskopik paslanmaz saclar | Kademeli kapaklar eksenle birlikte açılıp kapanır |
| Hortumlar | Tavandan Kule 1 bağlantılarına sarkan ikisi siyah, ikisi metal örgülü spiral | Dört hortum; Kule 1 ile birlikte bükülür |
| Bor yağı | Sol duvarda pirinç bağlantı bloğu, aynanın çevresine giden bakır borular, iki küçük vana | Aynı. Hangi borunun hava taşıdığı görünmüyor (VARSAYIM) |
| Parça oluğu | Aynanın altından öne inen, yarıklı paslanmaz oluk; ucunda beyaz tampon | Oluk öne doğru 120 mm sürülür, parça oluktan konveyöre kayar |
| Kabin | Beyaz iç sac, sol duvarda dikdörtgen LED penceresi | Aynı |
| Ana şalter | Kilitlenebilir kol, JDS-5: I-ON, TRIPPED, O-OFF, RESET; altında DİKKAT etiketi | Çalışır: kapalıyken kontrol açılmaz. Pano kapağındaki yeri VARSAYIM |
| Etiketler | Kapı (üçlü DİKKAT), Robust panosu, Robust TEHLİKE (Etk-04), yağlama, ana şalter, pano kliması | Gerçek metinleriyle basıldı |
| Monitor sayfası | İki kanal yan yana, Loading Rate çubukları (0–200 ölçeği), Accu. Time, Run Time, Interrupt Line / Colum NO., Part Count, Param. Set, SpindleStatus, iki program penceresi | Aynı yerleşim ve renkler. Tarih ve saat gerçek saattir |
| Monitor yazılım tuşları | F1, F4, F5, F7, F8 dolu; AUTO modunda F2, F3, F6 boş | Aynı. MDI Input yalnız MDI modunda çıkar. ▶ sayfasında kılavuzdaki sırayla F1 Graph Adjust, F2 Set Shift Angle vardır; simülatörün Sim. Switch ve Block Skip tuşları onların arkasına taşındı (F3, F4: VARSAYIM) |
| Duran eksen yükleri | X1 %0, Y1 %25, Z1 %3, C1 %0, X2 %7, Z2 %2 | Aynı değerler. Y1 yükü düşey ekseni doğrular. Hareket ve kesme payı VARSAYIM |
| SpindleStatus | 1st–6th Spindle, hepsi 0 RPM | 1st = fener mili, 2nd = canlı takım (VARSAYIM) |
| El çarkı | Çelik kadran, sayılar saat yönünün tersine artar, tırtıllı gövde, parmak kolu 50 hizasında | Aynı. Önceki 3B kadranın sayı yönü tersti |
| Acil duruş | Sarı halkada kırmızı EMERGENCY STOP yazısı | 3B halkaya da basıldı |
| Interrupt Line / Colum NO. | 89 ve 5 | Çevrimin durduğu satır ve o satırın uzunluğu. Feed Hold da yazar (VARSAYIM) |
| Merkezi yağlama | Liangsheng BE-3, BE2232-210X, 110–140 ml/dak, 17–20 kgf/cm², ISO VG 32, 30 dakikada bir 15–20 s; hata kodları ERO, ERP, ERS | Aralık 30 dakika, süre 18 s. Önceki değerler (VG 68, 10 dakika, 4 s) yanlıştı. Hazne tüketimi 2 litrelik hazne varsayımıyla |

### Arka bölme (23.12.2026, arka sac sökülüyken çekilen 6 fotoğraf)

| Konu | Fotoğraf | Simülatör |
|---|---|---|
| Kule 1 eksen sırası | Altta derinlik ekseni X1, üstünde boyuna Z1, kolonun önünde Y1 | Aynı. Önceki modelde Z1 altta, X1 üstteydi |
| Kule 1 servoları | X1 arkada, eşiğin üstünden taşar; Z1 ayna tarafında; Y1 kolonun tepesinde | Aynı |
| Kolon | Geniş tabanlı, omuzlu, raflı ve pencereli siyah döküm | Aynı biçim. Ölçüler oranla (VARSAYIM) |
| İç duvar | Paslanmaz kademeli saclar; siyah merdiven levhalar, üçgen payandalar ve iki yatay kiriş taşır | Aynı. X1 ile derinlikte yürür, yan saclar Z1 ile kayar. Önceki modelde yoktu |
| Tavan | Katlı paslanmaz sac, iki uçta kelepçeli tahliye hortumu | Aynı. Hortumların tavan sıvısını indirdiği yorumdur (VARSAYIM) |
| Zemin | Kaidenin iki yanında beyaz talaş tepsisi, beyaz çerçeve ve eşik | Aynı |
| Kılıflar | Biri kolon tepesindeki dirseğe, biri X arabasına, biri X1 motoruna giden siyah spiral kılıf; arka eşikte kahverengi telli hortum | Aynı. İlk ikisi eksenlerle bükülür. Telli hortumun görevi görünmez (VARSAYIM) |
| Yağlama | Kolon tabanının arkasında 5 çıkışlı dağıtıcı, ince siyah hatlar | Aynı. Hangi çıkışın nereye gittiği görünmez (VARSAYIM) |
| Arka yüz | Pano kapısı, sökülen geniş panjurlu sac, pompa gözlü dar sac | Üç bölüm; önceki modelde üç eş panjurdu |
| Ana şalter | Pano kapısının üstünde, arkada | Kapıya taşındı. Önceden sağ yan sacdaydı |
| Yağlama pompası | Dar sacın alt gözünde, gömme | Göze alındı. Önceden sacın dışında duruyordu |
| Hidrolik ünite | Pano altında, yerde, kulplu koyu sandık | Oraya taşındı. Sandığın hidrolik ünite olduğu üstündeki motor ve rakorlardan çıkarıldı (VARSAYIM) |
| Voltaj regülatörü | Arka sol köşenin arkasında | Oraya taşındı |

MDI satırı artık seçili kanalda çalışır: `$2` seçiliyken Kule 2 yürür, Kule 1 takımı çağrılırsa `MLC-107` verir. Önceden kanal ne olursa olsun Kule 1 yürüyordu.

Pano fotoğrafındaki ekranda gerçek bir program açıktır. Müşteri bilgisi içerdiği için metni buraya alınmadı. Programdan doğrulananlar: `G4.1 P1` kanal beklemesi, `T3636` ve `T11` yazımı, `M98 P9001` alt program çağrısı, `$1` ve `$2` bölümleri.

## Sol yan ve fener mili arkası fotoğraf denetimi (23.12.2026)

Kaynak: sahibinin gönderdiği 7 fotoğraf (FOTO 22–28). Biçim ve dizilim fotoğraftan, milimetreler kayış, silindir ve kapı oranından çıkarıldı.

| Konu | Fotoğrafta | Önceki model | Şimdi |
|---|---|---|---|
| Fener mili kutusu | Siyah, kaburgalı, üst köşeleri pahlı döküm | Gri, düz kutu; 470 mm | Siyah, 6 kaburga; 310 mm |
| Kayış | Kasnağın dişleri kayış kenarında görünür | Poly-V, muhafazalı | Triger kayış ve dişli kasnak; muhafaza kaldırıldı |
| Fener motoru | Milin altında, kayışın sol tarafında | Kutunun arkasında, kayışın sağında | Fotoğraftaki yerinde; arka ucu panjur kutusunda |
| Fren | Diskte kırmızı kaliper, yarıklı braket | Yoktu | Eklendi |
| Enkoder | Kasnağın önünde ince halka ve iki cıvatalı kafa | Yoktu | Eklendi |
| Silindir | Çelik gövde, kanatlı dağıtıcı, sızıntı kutusu, iki saydam hortum | Tek küçük dağıtıcı | Dört ayrı parça ve hortumlar |
| Çekme borusu | Sol kapıdaki açıklıktan dışarı çıkar | Kapının 32 mm dışında bitiyordu | 85 mm taşar |
| Ön sol kapı | Tabana kadar iner, panjur kutusu üstündedir | Kısa kapı, 300 x 330 kutu | 1292 mm kapı, 390 x 420 kutu |
| Yakalayıcı | AirTAC silindir, iki sensör, iki kılavuz mil | Siyah tek gövde | Eklendi |
| Hava valfleri | Dışta 4V210-08; arka kapının ardında ikinci valf | Yalnız dıştaki | İkisi de var |
| Bant geçişi | Paslanmaz flanş, büyük motor kutusu, kırmızı şalter | Flanş yok, yeşil şalter | Düzeltildi |
| Hava tabancası | Bant ucunun yanında | Yalnız spiral hortum | Eklendi |

Varsayımlar: kaliperin görevi (C ekseninde mili kilitlemek) ve basınç kaynağı, dış valfin yakalayıcıyı sürmesi, iç valfin hava memesini açması, kalın siyah hortumun meme bloğunu beslemesi, saydam hortumların alt uçları ve motor kasnağının diş sayısı. Fren için benzetime işlev ya da M kodu eklenmedi.

Dıştaki regülatörün göstergesi yaklaşık 0,48 MPa okur. Bu, yalnız yanındaki valfin ayarıdır; benzetimdeki 6 bar ana hat basıncı değiştirilmedi. İbre hava ayarını izler: ana hat 4,8 barın altına inerse gösterge de düşer, üstünde 0,48 MPa'da kalır. Fotoğrafta camın arkasında görünen turuncu delikli yüzey eldiven yansıması sayıldı, modele alınmadı. Bakım kapağı fotoğraflarda takılı değildir; modelde takılı durur, sökülebilir.

Kule 1 X = 225 ve Z = 235 strok sonlarında yeni parçalarla çakışma bulunmadı (ağ kesişimi hesabı).

## Metin çelişkilerinin giderilmesi (23.12.2026)

| Konu | Önce | Şimdi | Dayanak |
|---|---|---|---|
| Gövde malzemesi | Aynı kartta GG30 ve GGG40 | Dökme demir; GG30 varsayım olarak yazılı | Belge yok |
| Sistem basıncı | 32 bar | 30 bar, pens ile aynı | Göstergelerin fotoğrafı |
| `M19` | Bir derste C ekseni, bir derste mil konumlama | Mili C0 açısına getirir ve C eksenini bağlar; `M20` çözer | Konumlama kılavuzdan, C bağlantısı simülatör kabulü |
| Canlı milin ters dönüşü | Eğik diş örneğinde `M14` | `M64` | Simülatör ve kılavuz |
| Dikey eksenler | Yalnız Y1 | Y1 ve X2 | Makine fotoğrafı |
| Pano kliması filtresi | Aylık | Haftalık | Klima etiketi |
| Açılıştaki I düğmesi | "Beyaz I"; panoda iki beyaz I var | Sol altta, el çarkının altındaki I | Pano fotoğrafı |
| Pano sıcaklığı | 45 °C'de alarm denip 50 °C yazılıyordu | 50 uyarı, 62 duruş, RESET için 45 altı | Simülatör kabulü |
| `B-Stop` | Mil döner, kapı açılmaz; ama `M01` ölçü için denirdi | STOP ile mil durdurulur, kapı açılır | Simülatör davranışı |
| Bor yağı | Bir yerde yanıcı yağ, bir yerde %8–10 karışım | Su ile karışım; kalıntı, buhar ve talaş yanabilir | Varsayım |
| Kapı ve hava | Hava düşünce kapı yavaşlar denirdi | Cümle kaldırıldı; kapı hareketi havaya bağlı değil | Simülatör davranışı |
| Hidrolik yağ soğutucusu | Var gibi yazılıydı | Bilinmediği yazıldı | Belge yok |
| Acil duruş | Hidrolik pompadan söz edilmiyordu | Pompanın da durduğu yazıldı | Simülatör davranışı |

Gerçek programdaki `M98 P9001`, `T3636` ve `$2` içinde `T11` hâlâ çalışmaz. Bunlar metin çelişkisi değildir; üreticinin alt programı ve takım tablosu gerekir.

## Kona M28-12 işi (23.12.2026)

Kaynak: çizim fotoğrafı. Sitede firma, müşteri, kod, resim numarası ve kişi alanları kapatılmış hâli gösterilir (`public/resim/kona-cizim.jpg`). Özgün fotoğraf git dışındadır.

| Konu | Resimdeki bilgi | Simülatördeki karşılığı |
|---|---|---|
| Malzeme, ham çubuk | CW603, 607, 608; el yazısı Ø25 | Pirinç, Ø25, pens Ø25 |
| Zincir kontrolü | Ø21,9, 4 mm, 15° ve (Ø24) | 21,9 + 2 × 4 × tan 15° = 24,04 |
| İç koni | 25°, Ø18 ve Ø12,2, 2,35 ve 10 | 7,65 − 2,9 × tan 25° = 6,298; resimde 6,3 |
| Tırtıl grubu | 1,94; adım 0,52; diş 0,37 | 3 × 0,52 + 0,387 = 1,947 |
| Çevrim | el yazısı 60 sn | ilk parça 55,4 s, sonraki 50,3 s |
| Net ağırlık | el yazısı 18 g | 2022 mm³ × 8,5 g/cm³ = 17,2 g |

Varsayımlar:

- 10,5 ile 13 mm arasındaki delik çapı resimde yazılı değildir; çizim ölçeğinden Ø12,2 alındı.
- İşlem sırası, devir, ilerleme ve takımlar fabrikadan alınmadı. `vbmt2`, `kanal15`, `m11`, `ickanal`, `icprofil` takımları bu iş için tasarlandı.
- Dış kanal derinliği ve tırtıl adımı için resimde tolerans yoktur; ±0,05 alındı. Diğer toleranssız ölçülerde ISO 2768-m tablosu geçerlidir.
- R0,08 uç, 0,2 derinlik ve 7°/37° yanlar dişi 0,387 mm genişletir; resim 0,37 yazar. Fark R toleransı (±0,05) içinde kapanır.

Sınır: stok profili 0,05 mm adımla tutulur. Bu yüzden 0,15 mm diş arası ve 0,37 mm diş genişliği ölçüm tablosunda yoktur; adet, dip çapı ve adım ölçülür. `tests/unit/kona.test.ts` işlenen profilin resimden sapmasını 0,03 mm ile sınırlar.

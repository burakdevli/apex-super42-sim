// 3B gorevler ve rehberli isleme. Adimlar gercek makine durumunu denetler; "Tamam" tusu yalniz okuma adimlarinda vardir.
import { JOB, type Job } from '../cnc-core/programs.ts';
import type { Cmd, PartMsg, Snap } from '../cnc-core/sim.ts';
import { ORDERS } from '../assembly-engine/graph.ts';
import { spareOf } from '../assembly-engine/spares.ts';
import { colletBad, FAULTS } from '../fault-engine/feeder.ts';
import { TOOL } from '../spec/tools.ts';

export interface Env { used: Set<string>; s0: Snap; parts: PartMsg[]; off: Set<string>; /** Yedegi raftan alinan parcalar. */ fresh: Set<string> }
export interface GStep { t: string; why?: string; /** Vurgulanacak kontrol. */ hint?: string; ok?: (s: Snap, e: Env) => boolean; view?: string; tab?: 'is' | 'takim' | 'besleyici' | 'ariza'; right?: 'pano' | 'prog' | 'olcu'; /** "Benim yerime yap". */ auto?: Cmd[]; tap?: string; slot?: number }
export interface Task { id: string; t: string; sec: 1 | 2; init: Cmd[]; steps: GStep[]; order?: string; fault?: string }
const T2 = (n: number): string => `T${String(n).padStart(2, '0')}`;

/** Is basina takim aciklamalari: islem sirasinda okunur. */
const SAY: Record<string, Record<number, [string, string]>> = {
  pim: { 1: ['T01 alın alıyor ve G73 ile kaba tornalıyor.', 'Alın pasosu Z0 çizgisini oluşturur. G73 profili kendisi pasolara böler; finiş için X’te 0,4 mm bırakır.'], 2: ['T02 G72 ile finiş geçiyor.', 'G96 kesme hızını sabit tutar; çap küçüldükçe devir artar.'], 4: ['T04 parçayı kesiyor. Yakalayıcı M33 ile parçanın altına girdi.', 'Merkeze yaklaşırken ilerleme düşer. Yakalayıcı geç gelirse parça talaş teknesine düşer.'] },
  ornek: { 1: ['T01 alın pasosunu alıyor.', 'Bütün boy ölçüleri bu yüzeyden verilir.'], 13: ['T13 punta deliği açıyor.', 'Punta, matkabın kaçmasını önler. Kule 2 parçaya alından yaklaşır.'], 14: ['T14 Ø11,5 matkabı boydan boya deliyor.', 'Ø12 delik için yanakta 0,25 mm kalır.'], 15: ['T15 deliği Ø12 ölçüsüne getiriyor.', 'Tolerans +0,10 / −0,05. Matkap bu toleransı tek başına tutamaz.'], 2: ['T02 dış çapları bitiriyor.', 'Bilezik Ø17,20 ±0,10, gövde Ø17,40. Uçta yalnız keskin köşe kırılır; resim fazla pah istemez.'], 3: ['T03 V kanalı tek dalışta açıyor.', 'Yanlar 45°, dip Ø15. Kumpas bu dibe girmez; prob cihazıyla ölçülür.'], 4: ['T04 boynu ve 30° koniyi işliyor, sonda parçayı kesiyor.', 'Boyun Ø15 × 10. Koni, uç radyüsü hesaba katılarak programlanmıştır.'], 5: ['T05 Ø10-R2 freze anahtar ağzını açıyor.', 'M19 fener milini C0 konumunda tutar; ikinci düzlük C180 konumunda açılır. Ölçü 13,90 ±0,1.'] },
  saplama: { 1: ['T01 alın ve kaba tornalama yapıyor.', '304 yapışkan talaş çıkarır. İlerleme 0,15 mm/dev altına inerse talaş kırılmaz.'], 2: ['T02 diş çapını bitiriyor.', 'Dış diş çapı anma ölçüsünden biraz küçük bırakılır: Ø11,90.'], 4: ['T04 diş boşaltma kanalını açıyor, sonda parçayı kesiyor.', 'Kanal olmazsa diş kateri çıkışta parçaya dalar.'], 3: ['T03 M12 × 1,75 dişi G78 ile çekiyor.', 'Her paso aynı açısal noktadan girer. Pasolar gittikçe incelir.'] },
  nipel: { 1: ['T01 altıköşeyi yuvarlağa indiriyor.', 'Kesintili talaş: uç her turda altı kez darbe alır. İlerleme yüzde 20 düşük tutulur.'], 2: ['T02 finiş geçiyor.', ''], 13: ['T13 punta deliği.', ''], 16: ['T16 Ø8,5 matkap boydan boya deliyor.', ''], 15: ['T15 Ø12 faturayı işliyor.', 'Delik kateri düz dip bırakır; matkap konik dip bırakırdı.'], 4: ['T04 diş boşaltma kanalı ve kesme.', ''], 3: ['T03 M16 × 1,5 dişi G21 ile çekiyor.', 'G21 her pasoyu ayrı satırda gösterir; öğrenmek için uygundur.'] },
  flans: { 1: ['T01 alın ve dış çap.', ''], 13: ['T13 punta.', ''], 14: ['T14 Ø11,5 matkap.', ''], 15: ['T15 Ø12 delik.', ''], 2: ['T02 finiş.', ''], 12: ['T12 Y ekseniyle 36 mm düzlükleri frezeliyor.', 'T12 en alttaki eksenel yuvadır. En üstteki T09 Y strokunun sınırında durur ve ±22 mm yanal harekete izin vermez. Y ekseni hareketi C ekseni enterpolasyonundan daha düz yüzey verir.'], 10: ['T10 dört adet Ø4,2 delik deliyor.', 'C ekseni her delik için 90° döner ve kilitlenir. G83 talaşı boşaltır.'], 11: ['T11 M5 kılavuz çekiyor.', 'G84 ilerlemeyi canlı mil devrine eşler. F’ye hatve yazılır: F0.8.'], 4: ['T04 parçayı kesiyor.', ''] },
  gres: { 1: ['T01 alın ve dış çapı kaba tornalıyor.', ''], 13: ['T13 punta deliği.', ''], 16: ['T16 Ø8,5 yağ deliğini boydan boya deliyor.', 'Eğik delik sonradan bu deliğe açılacak.'], 2: ['T02 dış çapı Ø18 ölçüsüne getiriyor.', ''], 5: ['T05 açılı kafa: X ve Z birlikte ilerliyor, Ø5 matkap 45° giriyor.', 'Yarıçapta 1 mm, boyda 1 mm: açı 45° olur. X çap yazıldığı için X 2 değişince Z 1 değişir.'], 6: ['T06 aynı eksende M6 kılavuz çekiyor.', 'Yol ilerlemesi F = S × hatve = 400 × 1. Dipte M64 canlı mili ters döndürür, takım aynı ilerlemeyle çıkar.'], 4: ['T04 parçayı kesiyor.', ''] },
  burc: { 1: ['Kule 1 kaba tornalarken Kule 2 G04.1 P1 satırında bekliyor.', 'İki kanal aynı P numarasında buluşunca birlikte devam eder.'], 13: ['Kule 2 matkabı Kule 1 ile aynı anda deliyor.', ''], 2: ['Kule 1 finiş geçiyor.', 'G04.1 P2 buluşması olmadan kesmeye geçilmez; matkap deliğin içinde olabilir.'], 4: ['T04 parçayı kesiyor.', ''] },
};
/** Her isin ogrettigi elle takma: is kurulunca bu takimlar rafta birakilir. */
const TEACH: Record<string, number[]> = { pim: [], ornek: [5], saplama: [3], nipel: [16], flans: [10], burc: [13], gres: [5] };

export const jobTask = (j: Job): Task => {
  const teach = TEACH[j.id], order: number[] = []; for (const m of j.prog.matchAll(/T(\d\d)\d\d/g)) { const n = +m[1]; if (order[order.length - 1] !== n) order.push(n); }
  const S: GStep[] = [
    { t: `${j.o} ${j.name}. Solda parça resmi, sağda pano. Çubuk ${j.shape.kind === 'altikose' ? 'AA' : 'Ø'}${j.shape.d}, ${({ inox303: 'AISI 303', inox304: 'AISI 304', pirinc: 'pirinç' })[j.mat]}.`, why: j.desc, view: 'genel', tab: 'is', right: 'olcu' },
    { t: `Besleyici ekranına bakın: Parça Boyu ${String(j.boy).replace('.', ',')} mm, Çubuk Çapı ${j.shape.d} mm olmalı.`, why: `Parça Boyu = parça ${j.len} + kesme ucu 2,5 + alın payı 0,3 = ${String(j.boy).replace('.', ',')} mm. Yanlış değer çubuğu takıma bindirir.`, view: 'besleyici', tab: 'besleyici', right: 'pano', ok: s => Math.abs(s.feeder.set.boy - j.boy) < 0.11 && Math.abs(s.feeder.set.cap - j.shape.d) < 0.11 },
    ...(j.id === 'nipel' ? [{ t: 'Pens aynasında önceki işin Ø20 pensi takılı. Takımlar sekmesinde pensi 22 mm altıköşe ile değiştirin.', why: 'Yuvarlak pens altıköşe çubuğu yalnız köşelerinden tutar; AA22 çubuğun köşegeni 25,4 mm olduğu için Ø20 pense hiç girmez.', tab: 'takim' as const, view: 'ic', auto: [{ k: 'collet' as const, shape: j.shape }], ok: (s: Snap) => !colletBad(j.shape, s.collet) }] : []),
    ...teach.map((n): GStep => ({ t: `${T2(n)} yuvası boş. Takımlar sekmesinde ${T2(n)} satırını seçin, ${TOOL.get(j.tools[n])!.name} takımını takıp ölçün.`, why: TOOL.get(j.tools[n])!.note, tab: 'takim', slot: n, view: 'ic', auto: [{ k: 'mount', slot: n, tool: j.tools[n] }], ok: s => s.slots[n] === j.tools[n] })),
    { t: 'AUTO modunu seçin ve kapının kapalı olduğunu kontrol edin.', hint: 'auto', right: 'pano', view: 'pano', tap: 'auto', ok: s => s.mode === 'AUTO' && s.door < 0.02 },
    { t: 'İlk parçada hızlı hareketi düşürün: Rapid seçicisini %25 konumuna alın.', why: 'Ofset hatası varsa takım parçaya hızlı değil yavaş yaklaşır; Feed Hold için zaman kalır.', hint: 'rap', auto: [{ k: 'knob', id: 'rap', i: 1 }], ok: s => s.knob.rap <= 1 },
    { t: 'SBK tuşunu açın. Program satır satır ilerler.', hint: 'sbk', tap: 'sbk', ok: s => s.tg.sbk },
    { t: 'CYCLE START basın. Her basışta bir satır çalışır; en az üç satır ilerletin.', why: 'Yeni programda ilk satırlar koordinat sistemini, pensi ve çubuk sürmeyi kurar.', hint: 'start', tap: 'start', right: 'pano', ok: s => s.ch[0].line >= 3 || s.ch[0].tool > 0 },
    { t: 'Güvendeyiz: SBK tuşunu kapatın, Rapid seçicisini %100 yapın ve CYCLE START ile sürdürün.', hint: 'start', auto: [{ k: 'knob', id: 'rap', i: 3 }], tap: 'sbkstart', ok: s => !s.tg.sbk && s.knob.rap === 3 && s.state === 'Busy' },
    { t: 'Pens açıldı, Robust çubuğu sürüyor. Çubuk Z0 çizgisini 0,3 mm geçince pens kapanır.', why: 'Bu 0,3 mm alın pasosunda temizlenir.', view: 'ic', right: 'prog', ok: (s, e) => s.ch[0].tool > 0 || s.partNo.total > e.s0.partNo.total },
    ...order.filter((n, i) => order.indexOf(n) === i).map((n, i): GStep => { const [t, why] = SAY[j.id]?.[n] ?? [`${T2(n)} çalışıyor.`, '']; return { t, why: why || TOOL.get(j.tools[n])?.note, view: i % 2 ? 'ic' : 'takim', right: 'prog', ok: (s, e) => { const rest = order.slice(order.indexOf(n) + 1), c = [s.ch[0].tool, s.ch[1].tool]; return (n !== c[0] && n !== c[1] && c.some(q => rest.includes(q))) || s.partNo.total > e.s0.partNo.total; } }; }),
    { t: 'Parça kesildi, yakalayıcı onu banda bırakıyor.', why: 'Ölçü raporu parça banda geçince açılır.', view: 'ic', ok: (_s, e) => e.parts.some(p => p.job === j.id) },
    { t: 'Ölçüm sekmesinde parçayı resimle karşılaştırın.', why: j.id === 'ornek' ? 'Resim notu: en çok 15 dakikada bir ölçü alınır; V kanal dibi prob ile ölçülür.' : 'Seri üretimde ilk parça onayı alınmadan çevrim sürdürülmez.', right: 'olcu', view: 'besleyici' },
  ];
  return { id: `is-${j.id}`, t: j.name, sec: 2, init: [{ k: 'job', id: j.id }, ...teach.map((n): Cmd => ({ k: 'mount', slot: n, tool: null })), ...(j.id === 'nipel' ? [{ k: 'collet', shape: { kind: 'yuvarlak', d: 20 } } as Cmd] : []), { k: 'speed', v: 1 }], steps: S };
};

const P = (id: string, t: string, init: Cmd[], steps: GStep[]): Task => ({ id, t, sec: 2, init, steps });
const PANEL: Task[] = [
  P('acilis', 'Kontrolü açma ve referans', [{ k: 'job', id: 'pim' }, { k: 'key', id: 'poff', on: true }, { k: 'key', id: 'poff', on: false }], [
    { t: 'Kontrol kapalı. Sol altta, el çarkının altındaki I düğmesine basın.', why: 'Önce ana şalter, sonra kontrol enerjisi açılır. Kapatırken sıra terstir.', hint: 'pon', tap: 'pon', view: 'pano', right: 'pano', ok: s => s.power },
    { t: 'Eksen konumları bilinmiyor. HOME modunu seçin.', hint: 'home', tap: 'home', ok: s => s.mode === 'HOME' },
    { t: 'Önce X↑ ile Kule 1’i parçadan uzaklaştırın.', why: 'Önce X, sonra Z: takım parçanın veya aynanın içindeyse Z hareketi çarpma yapar.', hint: 'jxp', tap: 'jxp', ok: s => s.leds.includes('jxp') },
    { t: 'Y↑ ve Z→ ile Kule 1’in kalan eksenlerini referansa gönderin.', hint: 'jzp', tap: 'jyp,jzp', ok: s => s.leds.includes('jzp') && s.leds.includes('jyp') },
    { t: 'B tuşuyla Kule 2’yi seçin, önce Z→ sonra X↑ basın.', why: 'Kule 2 takımı deliğin içinde olabilir. Bu kulede önce Z geri çekilir.', hint: 'selB', tap: 'selB,jzp,jxp', ok: s => s.path === 2 && s.leds.includes('jzp') && s.leds.includes('jxp') },
    { t: 'C⊂ tuşuyla fener milinin sıfır açısını alın. Bütün eksenler tamamlanınca makine hazırdır.', hint: 'jcp', tap: 'jcp', ok: s => s.homed }]),
  P('mpg', 'El çarkı ile hassas yaklaşma', [{ k: 'job', id: 'pim' }], [
    { t: 'MPG modunu seçin.', hint: 'mpg', tap: 'mpg', view: 'pano', right: 'pano', ok: s => s.mode === 'MPG' },
    { t: 'X↓ tuşuna basarak çarkın süreceği ekseni X yapın.', hint: 'jxm', tap: 'jxm', ok: (_s, e) => e.used.has('jxm') || e.used.has('jxp') },
    { t: 'Rapid seçicisini X100 konumuna alın: her çentik 0,1 mm.', why: 'X250 parçaya yakın kullanılmaz. Son yaklaşma X10 veya X1 ile yapılır.', hint: 'rap', auto: [{ k: 'knob', id: 'rap', i: 2 }], ok: s => s.knob.rap === 2 },
    { t: 'Çarkı eksi yöne çevirin ve kuleyi en az 5 mm ilerletin.', hint: 'wheel', view: 'pano', auto: [{ k: 'wheel', n: -60 }], ok: (s, e) => e.s0.ax[0] - s.ax[0] >= 5 },
    { t: 'X10 konumuna geçip birkaç çentik daha çevirin. Ekrandaki değişimi izleyin.', why: 'X değeri çap gösterir: 0,01 mm eksen hareketi ekranda 0,02 mm görünür.', hint: 'wheel', auto: [{ k: 'knob', id: 'rap', i: 1 }, { k: 'wheel', n: -5 }], ok: (s, e) => s.knob.rap === 1 && e.used.has('wheel') }]),
  P('takim', 'Takım değiştirme ve ölçme', [{ k: 'job', id: 'saplama' }, { k: 'mount', slot: 3, tool: null }, { k: 'mount', slot: 3, tool: 'vkanal' }], [
    { t: 'O3000 programı T03 yuvasında diş kateri ister; şu an V kanal kateri takılı. Takımlar sekmesinde T03 satırını seçin.', tab: 'takim', view: 'ic', slot: 3 },
    { t: 'V kanal katerini sökün.', why: 'Takım yalnız mil dururken sökülür. Yuva tabanı bezle silinir; tek talaş 0,02 mm kaçıklık yapar.', tab: 'takim', slot: 3, auto: [{ k: 'mount', slot: 3, tool: null }], ok: s => s.slots[3] !== 'vkanal' },
    { t: '16ER 60° diş katerini takıp ölçün.', why: 'Ölçme, takım ucunun X ve Z uzaklığını geometri ofsetine yazar ve aşınma ofsetini sıfırlar.', tab: 'takim', slot: 3, auto: [{ k: 'mount', slot: 3, tool: 'dis60' }], ok: s => s.slots[3] === 'dis60' },
    { t: '22TB üzerinde OFFSET tuşuna basın ve T03 satırındaki geometri değerlerini okuyun.', hint: 'offset', tap: 'offset', right: 'pano', view: 'pano', ok: (_s, e) => e.used.has('offset') }]),
  P('ofset', 'Ölçü düzeltme: aşınma ofseti', [{ k: 'job', id: 'pim' }, { k: 'wear', no: 2, x: 0.12, z: 0 }, { k: 'speed', v: 2 }], [
    { t: 'Finiş kateri T02 aşındı; parça büyük çıkacak. AUTO modunda bir parça işleyin.', hint: 'start', tap: 'start', right: 'pano', view: 'ic', ok: (_s, e) => e.parts.length > 0 },
    { t: 'Ölçüm sekmesinde kırmızı çapları okuyun. Fark kaç mm?', why: 'Bütün çaplar aynı miktarda büyükse neden T02 X ofsetidir. Tek çap bozuksa neden programdır.', right: 'olcu' },
    { t: 'Takımlar sekmesinde T02 X aşınma ofsetini 0,12 mm azaltın (−0,01 tuşuna 12 kez).', why: 'Çap büyükse ofset eksi yönde değişir. X ofseti çap olarak girilir; ikiye bölünmez.', tab: 'takim', slot: 2, auto: [{ k: 'wear', no: 2, x: -0.12, z: 0 }], ok: s => Math.abs(s.offs[1][3]) < 0.011 },
    { t: 'Bir parça daha işleyin ve ölçüyü doğrulayın.', hint: 'start', tap: 'start', right: 'olcu', ok: (_s, e) => e.parts.length > 1 && e.parts[0].r.every(r => r.ok) }]),
  P('estop', 'Acil duruş ve kurtarma', [{ k: 'job', id: 'pim' }, { k: 'speed', v: 1 }], [
    { t: 'CYCLE START ile çevrimi başlatın ve kesmeye girmesini bekleyin.', hint: 'start', tap: 'start', right: 'pano', view: 'ic', ok: s => s.cut[0].on > 0 },
    { t: 'EMERGENCY STOP butonuna basın.', why: 'Servo ve mil enerjisi kesilir. Pens kapalı kalır; parça düşmez.', hint: 'estop', tap: 'estop', ok: s => s.estop },
    { t: 'Nedeni giderdikten sonra butonu bırakın (tekrar basın).', hint: 'estop', tap: 'estop', ok: s => !s.estop },
    { t: 'RESET ile alarmı silin.', hint: 'reset', tap: 'reset', ok: s => !s.alarms.length },
    { t: 'T.H.OUT ile Kule 1’i parçadan uzaklaştırın.', why: 'Program ortadan başlatılmaz. Takım parçaya değiyorken yeniden başlatmak ucu kırar.', hint: 'thout', tap: 'thout', ok: s => s.ax[0] > 100 }]),
  P('basinc', 'Pens basıncını ayarlama', [{ k: 'job', id: 'pim' }, { k: 'reg', i: 1, v: 14 }], [
    { t: 'Sağ kolondaki üst göstergeyi okuyun: basınç 30 barın altında.', why: 'Pens 18 barın altında tam açılmaz, 20 barın altında çubuk kayabilir.', view: 'pano', tab: 'besleyici', ok: s => s.press < 20 },
    { t: 'Üst regülatörü + yönde çevirip 30 bara getirin. Besleyici sekmesindeki + tuşu veya 3B kol üzerinde tekerlek kullanın.', tab: 'besleyici', auto: [{ k: 'reg', i: 1, v: 30 }], ok: s => s.setPress >= 29 && s.setPress <= 32 && s.press > 27 },
    { t: 'CLAMP tuşuyla pensi bir kez açıp kapatın; basıncın 27 barın üstünde kaldığını doğrulayın.', hint: 'clamp', tap: 'clamp', right: 'pano', ok: (s, e) => e.used.has('clamp') && s.clamp > 0.95 && s.press > 27 }]),
  P('panosicak', 'Pano sıcaklığı alarmı', [{ k: 'job', id: 'pim' }, { k: 'act', id: 'panoisi', v: 49 }, { k: 'act', id: 'klima', v: 0 }], [
    { t: 'Panonun yan yüzündeki klimanın termostatını okuyun. İç sıcaklık yükseliyor; 50 °C aşılınca MLC-131 gelir.', why: 'Sürücüler ısındıkça akımı kısar, sonra alarm verir. Yirmi dört saat çalışan makinede ilk bakılacak yer pano sıcaklığıdır.', view: 'klima', tab: 'besleyici', ok: s => s.alarms.some(a => a.code === 'MLC-131') },
    { t: 'Klima durmuş. Gövdesine dokunarak veya Besleyici sekmesindeki “Yardımcı üniteler” satırından klimayı açın.', why: 'Pano kapağını açık bırakmak çözüm değildir: yağ buharı kartların üstüne yapışır.', view: 'klima', tab: 'besleyici', auto: [{ k: 'act', id: 'klima', v: 1 }], ok: s => s.ac },
    { t: 'Sıcaklığın 45 °C altına inmesini bekleyin.', why: 'Erken RESET alarmı geri getirir. Klima çalıştığı halde sıcaklık inmiyorsa filtre tıkalıdır.', view: 'klima', ok: s => s.cab < 45 },
    { t: 'RESET ile alarmı silin.', hint: 'reset', tap: 'reset', right: 'pano', ok: s => !s.alarms.length }]),
  P('yanacek', 'Besleyiciyi yana çekme', [{ k: 'job', id: 'pim' }], [
    { t: 'El kumandasında mavi MANUAL tuşuna basın.', why: 'AUTO modda besleyici kendi başına çubuk yükleyebilir. Elle iş yapmadan önce otomatik çevrim kapatılır.', tab: 'besleyici', view: 'besleyici', auto: [{ k: 'fkey', id: 'manual', on: true }, { k: 'fkey', id: 'manual', on: false }], ok: s => !s.feeder.auto },
    { t: 'Sol ön ayaktaki kırmızı ray kilit kolunu açın.', why: 'Fener milinin içinde çubuk varsa önce ◀◀ ile geri çekilir. Çubuk içerideyken yana itmek çubuğu eğer.', tab: 'besleyici', view: 'ray', auto: [{ k: 'act', id: 'kilit', v: 0 }], ok: s => !s.feeder.phys.lock },
    { t: 'Besleyiciyi raylar üzerinde sonuna kadar yana çekin.', tab: 'besleyici', view: 'ray', auto: [{ k: 'act', id: 'yanacek', v: 1 }], ok: s => s.feeder.phys.slide > 499 },
    { t: 'Fener milinin arkası açıldı. Çekme borusu ucu, silindir ve kılavuz burç bu konumda temizlenir.', why: 'Bu sırada çevrim başlamaz; Cycle Start “Besleyici yana çekili” uyarısı verir.', view: 'arka' },
    { t: 'Besleyiciyi yerine itin.', tab: 'besleyici', view: 'ray', auto: [{ k: 'act', id: 'yanacek', v: 0 }], ok: s => !s.feeder.phys.out && s.feeder.phys.slide < 1 },
    { t: 'Kilit kolunu kapatın.', why: 'Kol açık kalırsa itme tepkisi gövdeyi kaydırır. Yeni çubuk burca çarpar ve MLC-202 gelir.', tab: 'besleyici', view: 'ray', auto: [{ k: 'act', id: 'kilit', v: 1 }], ok: s => s.feeder.phys.lock },
    { t: 'Yeşil AUTO tuşuyla besleyiciyi yeniden otomatiğe alın.', tab: 'besleyici', view: 'besleyici', auto: [{ k: 'fkey', id: 'auto', on: true }, { k: 'fkey', id: 'auto', on: false }], ok: s => s.feeder.auto }]),
];
const LAB: Task[] = ORDERS.map(o => ({ id: `sok-${o.id}`, t: o.t, sec: 1 as const, init: [], order: o.id, steps: [
  { t: `${o.t}: solda adımlar var. Sarı yanan parçalara dokunarak veya “Adımı yap” ile hedefe kadar sökün.`, why: o.why, ok: (_s, e) => e.off.has(o.target) }, ...(spareOf(o.target) ? [{ t: 'Eski parçayı kenara koyun ve “Yedeğiyle değiştir” ile raftan yenisini alın.', why: 'Şartname, canlı takım rulmanı, dişlisi ve mili için en az beşer yedek ister. Raftan eksilen parça aynı gün sipariş edilir.', ok: (_s: Snap, e: Env) => e.fresh.has(o.target) }] : []), { t: 'Şimdi “Ters sırayla tak” ile montajı tamamlayın.', why: 'Cıvatalar çapraz sırayla ve iki kademede sıkılır. Tork değeri adımda yazar.', ok: (_s, e) => e.off.size === 0 }] }));
const FLT: Task[] = FAULTS.map(f => ({ id: `ariza-${f.id}`, t: f.t, sec: 2 as const, init: [], fault: f.id, steps: [
  { t: 'Çevrim başladı. Arızanın oluşmasını bekleyin.', view: 'besleyici', tab: 'ariza', ok: s => !!s.diag }, { t: 'Röntgende temas oklarını inceleyin. Sensör tablosunda hangi satır beklenenden farklı?', why: 'Önce neden bulunur, sonra kurtarma yapılır. Yalnız RESET basmak arızayı geri getirir.', tab: 'ariza' },
  { t: 'Kurtarma sırasını baştan sona uygulayın.', tab: 'ariza', ok: s => (!s.diag || s.dstep >= s.diag.steps.length) && !s.alarms.length },
  { t: 'Neden giderildi. CYCLE START ile çevrimi yeniden başlatın.', why: 'Arızadan sonraki ilk parça mutlaka ölçülür.', hint: 'start', tap: 'start', right: 'pano', ok: s => !s.diag && !s.alarms.length && s.state === 'Busy' }] }));
export const taskOf = (id: string): Task | null => id.startsWith('is-') ? (JOB.has(id.slice(3)) ? jobTask(JOB.get(id.slice(3))!) : null) : [...PANEL, ...LAB, ...FLT].find(t => t.id === id) ?? null;
export const TASK_IDS = [...PANEL, ...LAB, ...FLT].map(t => t.id);

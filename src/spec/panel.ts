// Syntec 22TB + ST4022T kontrol kaydi. Konumlar pano fotografindan olculdu (0,381 mm/piksel).
// u: birimin solundan, v: ustunden (mm). Lejantlar fotograftaki gibidir.
export type Unit = 'tb' | 'op';
export type CtlKind = 'tus' | 'yazilim' | 'optus' | 'buton' | 'secici' | 'cark' | 'anahtar' | 'acil' | 'kapak';
export type CapCol = 'beyaz' | 'turkuaz' | 'gri' | 'mavi' | 'yesil' | 'bej';
export interface Ctl {
  id: string; unit: Unit; kind: CtlKind; u: number; v: number; w: number; h: number;
  /** Ana ve ikincil lejant; ic simge adi. */
  t: string; t2?: string; ic?: string; col: CapCol; led?: boolean;
  /** Turkce gorev aciklamasi (ipucu ve egitim). */
  help: string;
}
export const TB = { w: 400, h: 218 } as const, OP = { w: 400, h: 212 } as const;
/** Konsol: x araligi, on yuz z, birimlerin sol ust kosesi. */
export const CON = { x0: 160, x1: 700, z: 1062, tbTop: 1556, opTop: 1333, left: 232, face: 8 } as const;
export const SCREEN = { u: 41, v: 19, w: 211, h: 158.25 } as const;

const C: Ctl[] = [];
const mdi = (row: number, col: number, t: string, t2: string, col2: CapCol, help: string, id = `k_${t}`): void => { C.push({ id, unit: 'tb', kind: 'tus', u: 278.5 + col * 19.2, v: [28, 51, 72, 93, 114, 135, 156, 177][row], w: 14, h: 14.5, t, t2, col: col2, help }); };
([['pos', 'POS', 'APP', 'Koordinat ekranı'], ['prog', 'PROG', 'FILE', 'Program düzenleme; tekrar basınca dosya yöneticisi'], ['offset', 'OFFSET', 'SETTING', 'Takım ofset ve ayar ekranları'], ['monitor', 'MONITOR', '', 'İşleme izleme ekranı'], ['help', 'HELP', '', 'Alarm açıklaması ve yardım']] as const).forEach(([id, a, b, h], i) => mdi(0, i, a, b, 'turkuaz', h, id));
mdi(0, 5, 'RESET', '', 'beyaz', 'Alarmı siler, programı keser ve başa sarar', 'reset');
const rows: [string, string][][] = [[['O', 'A'], ['N', 'B'], ['G', 'C'], ['7', '%'], ['8', '@'], ['9', '#']], [['X', 'U'], ['Y', 'V'], ['Z', 'W'], ['4', '$'], ['5', ':'], ['6', '=']], [['F', 'E'], ['D', 'L'], ['H', '['], ['1', ']'], ['2', '<'], ['3', '>']], [['M', 'I'], ['S', 'J'], ['T', 'K'], ['-', '+'], ['0', '\\'], ['.', ',']], [['P', '('], ['Q', ')'], ['R', '&'], ['/', '*'], [';', '_']]];
rows.forEach((r, i) => r.forEach(([a, b], j) => mdi(i + 1, j, a, b, 'beyaz', `${a} yazar. SHIFT ile ${b} yazar.`)));
mdi(5, 5, 'ENTER', '', 'gri', 'Girişi onaylar', 'enter');
mdi(6, 0, 'PgUp', '', 'gri', 'Önceki sayfa', 'pgup'); mdi(6, 2, '↑', '', 'gri', 'İmleç yukarı', 'up'); mdi(6, 4, 'SPACE', '', 'gri', 'Boşluk', 'space'); mdi(6, 5, 'BACK', 'SPACE', 'gri', 'Son karakteri siler', 'back');
mdi(7, 0, 'PgDn', '', 'gri', 'Sonraki sayfa', 'pgdn'); mdi(7, 2, '↓', '', 'gri', 'İmleç aşağı', 'down'); mdi(7, 4, 'SHIFT', '', 'gri', 'Sonraki tuşun ikincil karakteri', 'shift'); mdi(7, 5, 'HOME', 'END', 'gri', 'Satır başı; SHIFT ile satır sonu', 'homeend');
for (const [id, t, c, h] of [['left', '←', 1, 'İmleç sola'], ['right', '→', 3, 'İmleç sağa']] as const) C.push({ id, unit: 'tb', kind: 'tus', u: 278.5 + c * 19.2, v: 166.5, w: 14, h: 14.5, t, col: 'gri', help: h });
['◀', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', '▶'].forEach((t, i) => C.push({ id: i === 0 ? 'sk_geri' : i === 9 ? 'sk_ileri' : `sk_${t}`, unit: 'tb', kind: 'yazilim', u: 32 + i * 25.8, v: 200, w: 16.4, h: 7, t, col: 'gri', help: i === 0 ? 'Üst menüye döner' : i === 9 ? 'Menünün devamı' : `Ekranın altındaki ${i}. menüyü seçer` }));

const op = (id: string, bl: 'L' | 'R', c: number, r: number, t: string, ic: string, col: CapCol, help: string): void => { C.push({ id, unit: 'op', kind: 'optus', u: (bl === 'L' ? 115.5 : 235.5) + c * 28, v: [75, 95.5, 116, 141.5, 161.5, 182][r], w: 14.4, h: 12.8, t, ic, col, led: true, help }); };
op('mpgsim', 'L', 0, 0, 'MPG SIM', 'sim', 'mavi', 'AUTO modda programı el çarkıyla adım adım yürütür'); op('sbk', 'L', 1, 0, 'SBK', 'sbk', 'mavi', 'Tek blok: her satır sonunda durur');
op('optskip', 'L', 2, 0, 'OPT.SKIP', 'skip', 'mavi', '/ ile başlayan satırları atlar'); op('optstop', 'L', 3, 0, 'OPT.STOP', 'ostop', 'mavi', 'M01 satırında durur');
op('spcw', 'L', 0, 1, 'CW', 'cw', 'yesil', 'Seçili mili saat yönünde döndürür (M03)'); op('spstop', 'L', 1, 1, 'STOP', 'spstop', 'beyaz', 'Seçili mili durdurur (M05)');
op('spccw', 'L', 2, 1, 'CCW', 'ccw', 'yesil', 'Seçili mili ters döndürür (M04)'); op('spm19', 'L', 3, 1, 'SP.M19', 'm19', 'beyaz', 'Fener milini C0 açısına konumlar ve C eksenini bağlar (M19); ikinci basış çözer (M20)');
op('apf', 'L', 0, 2, 'APF', 'apf', 'beyaz', 'Elektrik kesintisinde takımı parçadan uzaklaştıran koruma'); op('bfc', 'L', 1, 2, 'BFC', 'bfc', 'beyaz', 'Çubuk sürücü bağlantısını açar veya kapatır');
op('cont', 'L', 2, 2, 'CONT', 'cont', 'beyaz', 'Program sonunda baştan sürekli çalışma'); op('f2', 'L', 3, 2, 'F2', '', 'beyaz', 'Parça yakalayıcıyı elle açar ve kapatır');
op('jyp', 'L', 0, 3, 'Y↑', '', 'bej', 'Y ekseni + yönü'); op('jxp', 'L', 1, 3, 'X↑', '', 'bej', 'X ekseni: takımı eksenden uzaklaştırır'); op('jcp', 'L', 2, 3, 'C⊂', '', 'bej', 'C ekseni + yönü'); op('f3', 'L', 3, 3, 'F3', '', 'beyaz', 'Hava üfleme (soğutma seçimi: hava)');
op('jzm', 'L', 0, 4, 'Z←', '', 'bej', 'Z ekseni: aynaya doğru'); op('rapid', 'L', 1, 4, 'RAPID', 'rapid', 'beyaz', 'Basılı tutulurken jog hızlı ilerler'); op('jzp', 'L', 2, 4, 'Z→', '', 'bej', 'Z ekseni: aynadan uzağa'); op('f4', 'L', 3, 4, 'F4', '', 'beyaz', 'Yağ buharı toplayıcı');
op('jym', 'L', 0, 5, 'Y↓', '', 'bej', 'Y ekseni − yönü'); op('jxm', 'L', 1, 5, 'X↓', '', 'bej', 'X ekseni: takımı eksene yaklaştırır'); op('jcm', 'L', 2, 5, 'C⊃', '', 'bej', 'C ekseni − yönü'); op('f5', 'L', 3, 5, 'F5', '', 'beyaz', 'Parça konveyörü');
op('auto', 'R', 0, 0, 'AUTO', 'auto', 'mavi', 'Otomatik çalışma modu'); op('mdi', 'R', 1, 0, 'MDI', 'mdi', 'mavi', 'Elle satır girip çalıştırma modu'); op('home', 'R', 2, 0, 'HOME', 'home', 'mavi', 'Referansa gitme modu');
op('jog', 'R', 0, 1, 'JOG', 'jog', 'mavi', 'Elle sürekli hareket modu'); op('incjog', 'R', 1, 1, 'INC JOG', 'inc', 'mavi', 'Her basışta bir adım hareket'); op('mpg', 'R', 2, 1, 'MPG', 'mpg', 'mavi', 'El çarkı modu');
op('selA', 'R', 0, 2, 'A', 'mag', 'beyaz', 'Kule 1 kanalını seçer ($1)'); op('selB', 'R', 1, 2, 'B', 'mag', 'beyaz', 'Kule 2 kanalını seçer ($2)'); op('f1', 'R', 2, 2, 'F1', '', 'beyaz', 'Mil seçimi: fener mili veya canlı takım');
op('magcw', 'R', 0, 3, 'CW', 'magcw', 'beyaz', 'Elle modda sıradaki takımı eksene getirir'); op('chipcw', 'R', 1, 3, 'CHIP CW', 'chip', 'beyaz', 'Talaş konveyörü ileri'); op('chipccw', 'R', 2, 3, 'CHIP CCW', 'chip', 'beyaz', 'Talaş konveyörü geri (basılı tut)');
op('thin', 'R', 0, 4, 'T.H.IN', 'thin', 'beyaz', 'Seçili kuleyi parçaya yaklaştırır'); op('thinc', 'R', 1, 4, 'T.H.INC', 'thinc', 'beyaz', 'Seçili kuleyi basışta bir adım ilerletir'); op('thout', 'R', 2, 4, 'T.H.OUT', 'thout', 'beyaz', 'Seçili kuleyi güvenli konuma çeker');
op('clamp', 'R', 0, 5, 'CLAMP', 'clamp', 'beyaz', 'Pensi açar ve kapatır'); op('coolant', 'R', 1, 5, 'COOLANT', 'cool', 'beyaz', 'Bor yağı soğutmasını açar ve kapatır'); op('light', 'R', 2, 5, 'LIGHT 1', 'light', 'beyaz', 'Kabin aydınlatması');

const big = (id: string, kind: CtlKind, u: number, v: number, d: number, t: string, help: string): void => { C.push({ id, unit: 'op', kind, u, v, w: d, h: d, t, col: 'beyaz', help }); };
big('feed', 'secici', 123, 38, 24, 'İlerleme %', 'İlerleme oranı: %0–150'); big('spin', 'secici', 203, 38, 24, 'Mil devri %', 'Fener mili oranı: %50–120'); big('rap', 'secici', 281, 38, 24, 'Rapid % / adım', 'Hızlı hareket oranı ve el çarkı adımı');
big('wheel', 'cark', 53, 97, 78, 'MPG', 'El çarkı: tekerlek veya sürükleme ile döner'); big('key', 'anahtar', 348.6, 40, 24, 'Anahtar', 'Program koruma: O konumunda düzenleme kilitli');
big('start', 'buton', 331, 91, 25, 'I · CYCLE START', 'Programı başlatır'); big('hold', 'buton', 373, 90, 25, 'O · FEED HOLD', 'İlerlemeyi durdurur; mil dönmeye devam eder'); big('cover', 'kapak', 373, 72, 30, 'Koruma kapağı', 'Feed Hold butonunun şeffaf kapağı');
big('pon', 'buton', 35.5, 181, 27, 'I · KONTROL AÇ', 'Kontrol ünitesine enerji verir'); big('poff', 'buton', 73, 180, 27, 'O · KONTROL KAPAT', 'Kontrol enerjisini keser'); big('estop', 'acil', 356, 170, 42, 'EMERGENCY STOP', 'Acil duruş: bütün hareketi ve hidroliği keser');
export const CTLS = C;
export const CTL = new Map(C.map(c => [c.id, c]));
/** Kontrol merkezinin dunya konumu (mm), birim on yuzunde. */
export const ctlPos = (c: { unit: Unit; u: number; v: number }): [number, number, number] => [CON.left + c.u, (c.unit === 'tb' ? CON.tbTop : CON.opTop) - c.v, CON.z + CON.face];

/** Secici konumlari: deger ve aci (derece, saat yonu pozitif, 0 = yukari). */
export const FEED_POS = Array.from({ length: 16 }, (_, i) => ({ v: i * 10, a: -130 + i * (260 / 15) }));
export const SPIN_POS = Array.from({ length: 8 }, (_, i) => ({ v: 50 + i * 10, a: -105 + i * 30 }));
export const RAP_POS = [{ v: 1, r: 0, t: 'X1', t2: 'F0', a: -48 }, { v: 10, r: 25, t: 'X10', t2: '25', a: -16 }, { v: 100, r: 50, t: 'X100', t2: '50', a: 16 }, { v: 250, r: 100, t: 'X250', t2: '100', a: 48 }];

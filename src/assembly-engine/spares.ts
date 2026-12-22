// Yedek parca rafi. Sartname (Y4): canli takim rulmani, dislisi ve mili icin en az beser yedek.
export type SpareKind = 'disli' | 'mil' | 'rulman';
export const SPARE_MIN = 5;
export const SPARE: Record<SpareKind, { t: string; m: RegExp }> = {
  disli: { t: 'Tahrik dişlisi', m: /^cdisli\d$/ },
  mil: { t: 'Tahrik mili', m: /^cmil\d$/ },
  rulman: { t: 'ER25 mil rulmanı (çift)', m: /^burun\d+$/ },
};
export const spareOf = (id: string): SpareKind | null => (Object.keys(SPARE) as SpareKind[]).find(k => SPARE[k].m.test(id)) ?? null;
/** Raftaki parcanin sira numarasi (1..5) ve turu. */
const shelf = (id: string): [SpareKind, number] | null => { const m = /^yedek\.(disli|mil|rulman)\.(\d)$/.exec(id); return m ? [m[1] as SpareKind, +m[2]] : null; };

export class Spares {
  readonly left: Record<SpareKind, number> = { disli: SPARE_MIN, mil: SPARE_MIN, rulman: SPARE_MIN };
  /** Yenisiyle degistirilen makine parcalari. */
  readonly fresh = new Set<string>();
  /** Sokulmus parcayi raftaki yenisiyle degistirir. Hata metni veya null. */
  take(id: string, removed: boolean): string | null {
    const k = spareOf(id); if (!k) return 'Bu parçanın yedeği rafta tutulmaz.';
    if (!removed) return 'Önce eski parçayı sökün.'; if (this.fresh.has(id)) return 'Yeni parça zaten alındı, yerine takın.';
    if (!this.left[k]) return `Rafta ${SPARE[k].t} kalmadı. Yedek siparişi verin.`; this.left[k]--; this.fresh.add(id); return null;
  }
  refill(): void { for (const k of Object.keys(this.left) as SpareKind[]) this.left[k] = SPARE_MIN; }
  /** Raftan alinmis parca gorunmez. */
  gone(id: string): boolean { const s = shelf(id); return !!s && s[1] > this.left[s[0]]; }
  get low(): boolean { return Object.values(this.left).some(n => n < SPARE_MIN); }
}

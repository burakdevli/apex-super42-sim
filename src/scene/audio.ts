// Uzamsal ses: motor ugultusu, kesme hisirtisi, sogutma, tus ve alarm. Butun sesler sentezlenir, dosya yok.
import type { PerspectiveCamera } from 'three';
import { Vector3 } from 'three';
import type { Snap } from '../cnc-core/sim.ts';

export class Sound {
  on = false; private c: AudioContext | null = null; private out!: GainNode; private sp!: { o: OscillatorNode; o2: OscillatorNode; g: GainNode }; private lv!: { o: OscillatorNode; g: GainNode }; private cut!: { f: BiquadFilterNode; g: GainNode }; private cool!: GainNode; private servo!: { o: OscillatorNode; g: GainNode }; private amb!: GainNode; private alarm = ''; private ax: number[] = []; private at = 0; private f = new Vector3();
  toggle(): boolean { this.on = !this.on; if (this.on && !this.c) this.build(); if (this.c) { void this.c.resume(); this.out.gain.setTargetAtTime(this.on ? 0.55 : 0, this.c.currentTime, 0.05); } return this.on; }
  private build(): void {
    const c = this.c = new AudioContext(); this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(c.destination);
    const pan = (x: number, y: number, z: number): PannerNode => { const p = new PannerNode(c, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 0.9, rolloffFactor: 1.1, positionX: x, positionY: y, positionZ: z }); p.connect(this.out); return p; };
    const head = pan(-0.3, 1.15, 0.35), tool = pan(-0.1, 1.15, 0.35), tank = pan(0.3, 0.4, -0.9);
    const osc = (t: OscillatorType, f: number, to: AudioNode): { o: OscillatorNode; g: GainNode } => { const o = new OscillatorNode(c, { type: t, frequency: f }), g = c.createGain(); g.gain.value = 0; o.connect(g).connect(to); o.start(); return { o, g }; };
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (type: BiquadFilterType, f: number, q: number, to: AudioNode): { f: BiquadFilterNode; g: GainNode } => { const s = new AudioBufferSourceNode(c, { buffer: nb, loop: true }), fl = new BiquadFilterNode(c, { type, frequency: f, Q: q }), g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(to); s.start(); return { f: fl, g }; };
    const lp = new BiquadFilterNode(c, { type: 'lowpass', frequency: 900 }); lp.connect(head); const a = osc('sawtooth', 50, lp), b = osc('triangle', 100, lp); this.sp = { o: a.o, o2: b.o, g: a.g }; b.g.connect(a.g); b.g.gain.value = 0.5; this.lv = osc('triangle', 200, tool); this.cut = noise('bandpass', 2600, 1.4, tool); this.cool = noise('highpass', 3200, 0.5, tool).g; this.servo = osc('square', 300, tool); this.amb = noise('lowpass', 160, 0.7, tank).g;
  }
  private blip(f: number, t: number, v: number, type: OscillatorType = 'sine', to = f): void { const c = this.c; if (!c || !this.on) return; const o = new OscillatorNode(c, { type, frequency: f }), g = c.createGain(), n = c.currentTime; o.frequency.exponentialRampToValueAtTime(to, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0008, n + t); o.connect(g).connect(this.out); o.start(); o.stop(n + t); }
  click(): void { this.blip(1900, 0.03, 0.18, 'square', 700); } knob(): void { this.blip(900, 0.025, 0.2, 'square', 300); } tick(): void { this.blip(2600, 0.012, 0.12, 'square', 1400); } bolt(): void { this.blip(320, 0.09, 0.22, 'sawtooth', 640); } put(): void { this.blip(180, 0.12, 0.35, 'triangle', 70); } ok(): void { this.blip(660, 0.12, 0.2); setTimeout(() => this.blip(990, 0.2, 0.2), 110); }
  update(s: Snap, cam: PerspectiveCamera): void {
    const c = this.c; if (!c || !this.on) return; const t = c.currentTime, G = (p: AudioParam, v: number, k = 0.06): void => { p.setTargetAtTime(v, t, k); };
    const L = c.listener, p = cam.position; cam.getWorldDirection(this.f); if (L.positionX) { G(L.positionX, p.x); G(L.positionY, p.y); G(L.positionZ, p.z); G(L.forwardX, this.f.x); G(L.forwardY, this.f.y); G(L.forwardZ, this.f.z); }
    const r = s.rpm / 60; G(this.sp.o.frequency, 28 + r * 2.2); G(this.sp.o2.frequency, 56 + r * 6); G(this.sp.g.gain, s.rpm > 5 ? 0.05 + (s.rpm / 5000) * 0.13 : 0); G(this.lv.o.frequency, 90 + (s.lrpm / 60) * 9); G(this.lv.g.gain, s.lrpm > 5 ? 0.07 : 0);
    const q = Math.min(1, (s.cut[0].on + s.cut[1].on) / 260); G(this.cut.g.gain, q > 0 ? 0.05 + q * 0.3 : 0, 0.03); G(this.cut.f.frequency, 1500 + s.rpm * 0.5 + s.lrpm * 0.4); G(this.cool.gain, s.tg.coolant ? 0.07 : s.tg.air ? 0.12 : 0); G(this.amb.gain, s.power && !s.estop ? 0.22 : 0, 0.4);
    const dt = t - this.at; if (dt > 0.03) { let v = 0; for (let i = 0; i < 5; i++) v = Math.max(v, Math.abs(s.ax[i] - (this.ax[i] ?? s.ax[i])) / dt); this.ax = s.ax.slice(0, 5); this.at = t; this.servoWhine(Math.min(v, 420)); }
    const a = s.alarms[0]?.code ?? ''; if (a && a !== this.alarm) { this.blip(880, 0.35, 0.3, 'square', 860); setTimeout(() => this.blip(660, 0.45, 0.3, 'square', 640), 380); } this.alarm = a;
  }
  servoWhine(v: number): void { const c = this.c; if (!c || !this.on) return; this.servo.o.frequency.setTargetAtTime(220 + v * 2.6, c.currentTime, 0.04); this.servo.g.gain.setTargetAtTime(v > 4 ? Math.min(0.035, v / 9000) : 0, c.currentTime, 0.05); }
}

// Cizici, isik, atolye ortami, kamera. Sahne metre; model koku mm (0.001 olcek).
import { ACESFilmicToneMapping, AmbientLight, BackSide, BoxGeometry, Color, DirectionalLight, Fog, FrontSide, Group, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from 'three';
import { floorMat } from './materials.ts';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export type Tier = 'yuksek' | 'orta' | 'hafif';
export interface View { p: [number, number, number]; t: [number, number, number] }

/** Tavan seritli atolye: PMREM yansima kaynagi. */
const workshop = (): Scene => {
  const s = new Scene(), box = new BoxGeometry();
  const add = (c: number, i: number, p: number[], k: number[], side: any = FrontSide): void => { const m = new Mesh(box, new MeshBasicMaterial({ color: new Color(c).multiplyScalar(i), side })); m.position.set(p[0], p[1], p[2]); m.scale.set(k[0], k[1], k[2]); s.add(m); };
  add(0x5b6064, 0.34, [0, 5, 0], [26, 12, 26], BackSide);
  add(0x2c4450, 0.32, [0, -0.9, 0], [26, 0.2, 26]);
  for (const x of [-6, -2, 2, 6]) add(0xf3f8ff, 14, [x, 9.6, 0], [0.55, 0.1, 17]);
  add(0xdfe9f2, 3.4, [0, 6.6, -12.6], [22, 4.4, 0.2]);
  add(0xdfe9f2, 1.6, [12.6, 5.6, 0], [0.2, 4, 18]);
  add(0xffe6c4, 2.2, [-12.6, 5, 4], [0.2, 3, 7]);
  add(0xffffff, 3, [3, 5.6, 12.6], [12, 1.8, 0.2]);
  for (const x of [-9, -4.5, 0, 4.5, 9]) add(0x23262a, 0.4, [x, 5, -12.3], [0.5, 12, 0.4]);
  return s;
};

export class Stage {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  readonly camera: PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly root = new Group();
  readonly sun: DirectionalLight;
  tier: Tier = 'yuksek';
  private want = 3;
  private raf = 0;
  private anim: { t: number; d: number; a: Vector3; b: Vector3; ta: Vector3; tb: Vector3; done?: () => void } | null = null;
  /** Kare islemleri; true donerse yeniden cizilir. */
  readonly ticks: ((dt: number, now: number) => boolean)[] = [];
  readonly stats = { frames: 0, last: 0, ms: 0 };
  private host: HTMLElement;

  constructor(canvas: HTMLCanvasElement, host: HTMLElement) {
    this.host = host; host.style.overflow = 'hidden'; canvas.getBoundingClientRect = () => host.getBoundingClientRect(); // tuval CSS ile buyutulurken secim ve OrbitControls gercek alani gorsun
    const r = this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = SRGBColorSpace; r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 0.92;
    r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.shadowMap.autoUpdate = false; r.localClippingEnabled = true;
    const bg = new Color(0x14181c); this.scene.background = bg; this.scene.fog = new Fog(bg, 9, 21);
    const pm = new PMREMGenerator(r); this.scene.environment = pm.fromScene(workshop(), 0.015).texture; this.scene.environmentIntensity = 0.8; pm.dispose();
    this.camera = new PerspectiveCamera(34, 1, 0.05, 60);
    this.sun = new DirectionalLight(0xfff4e6, 1.7); this.sun.position.set(3.2, 7.4, 5.2); this.sun.target.position.set(-0.5, 0.7, 0); this.sun.castShadow = true;
    const sc = this.sun.shadow.camera; sc.left = -4.4; sc.right = 3.8; sc.top = 3.2; sc.bottom = -3; sc.near = 1; sc.far = 16; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.006; this.sun.shadow.radius = 3;
    this.scene.add(this.sun, this.sun.target, new AmbientLight(0xc9d6e2, 0.22));
    this.root.scale.setScalar(0.001); this.scene.add(this.root);
    this.floor();
    const c = this.controls = new OrbitControls(this.camera, canvas);
    c.enableDamping = true; c.dampingFactor = 0.12; c.zoomToCursor = true; c.minDistance = 0.12; c.maxDistance = 9; c.maxPolarAngle = Math.PI * 0.94; c.zoomSpeed = 1.1; c.rotateSpeed = 0.75;
    c.addEventListener('change', () => this.dirty());
    c.addEventListener('start', () => { this.anim = null; });
    this.tq = r.getContext().getExtension('EXT_disjoint_timer_query_webgl2') as Stage['tq'];
    const g = r.getContext(), dbg = g.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(dbg ? g.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); this.gpu = gpu;
    const touch = matchMedia('(pointer: coarse)').matches;
    this.setTier(/swiftshader|llvmpipe|software|basic render/i.test(gpu) ? 'hafif' : touch || /intel|mali|adreno/i.test(gpu) ? 'orta' : 'yuksek');
    new ResizeObserver(() => this.resize()).observe(host); this.resize();
    const w = document.createElement('i'); w.ariaHidden = 'true'; w.style.cssText = 'position:absolute;left:0;bottom:0;width:2px;height:2px;background:#14181c;pointer-events:none;will-change:opacity'; host.append(w);
    this.nabiz = w.animate([{ opacity: 0.3 }, { opacity: 0.9 }], { duration: 1000, iterations: Infinity, direction: 'alternate' }); this.warm();
    for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown'] as const) window.addEventListener(e, this.warm, { passive: true });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.dataset.gl = 'kayip'; });
    canvas.addEventListener('webglcontextrestored', () => { delete document.body.dataset.gl; this.shadows(); this.dirty(5); });
  }
  readonly gpu: string;

  setTier(t: Tier): void {
    this.tier = t; const s = t === 'yuksek' ? 4096 : t === 'orta' ? 2048 : 1024;
    this.sun.shadow.mapSize.set(s, s); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.shadows(); this.resize();
  }
  private resize(): void {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1, cap = this.tier === 'yuksek' ? 2 : this.tier === 'orta' ? 1.5 : 1;
    this.pr = Math.min(devicePixelRatio, cap); this.renderer.setPixelRatio(this.pr); this.renderer.setSize(w, h, false); this.fit();
    this.camera.aspect = w / h; this.camera.fov = w / h < 1 ? 46 : 34; this.camera.updateProjectionMatrix(); this.dirty(2);
  }
  private floor(): void {
    const m = new Mesh(new PlaneGeometry(44, 44), floorMat()); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.name = 'zemin'; m.renderOrder = 2; /* en son: makinenin arkasi elenir */ this.scene.add(m);
  }

  dirty(n = 1): void { this.want = Math.max(this.want, n); if (!this.raf) this.raf = requestAnimationFrame(this.frame); }
  shadows(): void { this.renderer.shadowMap.needsUpdate = true; this.dirty(); }
  go(v: View, ms = 900, done?: () => void): void {
    const b = new Vector3(...v.p), tb = new Vector3(...v.t);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0;
    if (ms <= 0) { this.anim = null; this.camera.position.copy(b); this.controls.target.copy(tb); this.controls.update(); this.dirty(3); done?.(); return; }
    this.anim = { t: 0, d: ms, a: this.camera.position.clone(), b, ta: this.controls.target.clone(), tb, done }; this.dirty();
  }
  /** Sayfa hic kare sunmadan durunca, ilk hareketteki sunum 130-460 ms bloke olabiliyor (olculdu: bos WebGL sayfasinda da var, surekli sunumda yok).
   *  Sahne cizilmeden, 2 piksellik bir CSS canlandirmasi sunumu ayakta tutar; son girdiden 60 s sonra durur. */
  private nabiz: Animation; private uyku = 0; private uykuAt = -1e9;
  private warm = (): void => { const n = performance.now(); if (n - this.uykuAt < 1000) return; this.uykuAt = n; clearTimeout(this.uyku); this.nabiz.play(); this.uyku = window.setTimeout(() => this.nabiz.pause(), 60_000); };
  start(): void { this.dirty(5); }
  /** Cizim dongusu duruyor mu. */
  get idle(): boolean { return !this.raf; }

  private frame = (now: number): void => {
    this.raf = 0; const dt = Math.min(0.1, (now - this.stats.last) / 1000 || 0.016); this.stats.ms = now - this.stats.last; this.stats.last = now;
    let again = false;
    if (this.anim) {
      const a = this.anim; a.t += dt * 1000; const k = Math.min(1, a.t / a.d), e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      this.camera.position.lerpVectors(a.a, a.b, e); this.controls.target.lerpVectors(a.ta, a.tb, e); again = true;
      if (k >= 1) { this.anim = null; a.done?.(); }
    }
    if (this.controls.update()) again = true;
    if (this.camera.position.y < 0.06) this.camera.position.y = 0.06;
    for (const f of this.ticks) if (f(dt, now)) again = true;
    if (again) this.want = Math.max(this.want, 2);
    if (this.want > 0) { this.want--; this.draw(now); }
    if (this.raf) return; /* kare icinde dirty() cagrildiysa zaten sirada: ikinci kez siralanmaz */
    if (this.want > 0 || again) this.raf = requestAnimationFrame(this.frame); else if (this.cur < 1) { clearTimeout(this.rest); this.rest = window.setTimeout(this.settle, 140); }
  };

  // ---- Uyarlamali cozunurluk: hareket surerken GPU suresi hedefte tutulur, durunca tam cozunurluk cizilir.
  private pr = 1; private cur = 1; private q = 1; private rest = 0; private ema = 0; private at = 0; private top = 1; private topAt = 0; private gq: WebGLQuery | null = null; private gqOn = false; private skip = 0;
  private readonly tq: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  /** Olculen GPU suresi (ms) ve o anki cozunurluk orani. */
  get gpuMs(): number { return this.ema; } get scale(): number { return this.cur; }
  private setScale(v: number): void { if (v === this.cur) return; this.cur = v; this.fit(); this.skip = 3; }
  /** Tuval bellegi sabit kalir (yeniden ayirmak 200-300 ms takilma yapar): sahne sol alt kosedeki kucuk alana cizilir, CSS onu buyutur. */
  private fit(): void {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1, k = this.cur, c = this.renderer.domElement.style;
    this.renderer.setViewport(0, 0, w * k, h * k); c.transformOrigin = '0 100%'; c.transform = k < 1 ? `scale(${1 / k})` : '';
  }
  private settle = (): void => { if (this.raf || this.cur >= 1) return; this.setScale(1); this.renderer.render(this.scene, this.camera); };
  private draw(now: number): void {
    clearTimeout(this.rest); this.setScale(this.q); const gl = this.renderer.getContext() as WebGL2RenderingContext, x = this.tq;
    if (x) {
      if (this.gq && !this.gqOn && gl.getQueryParameter(this.gq, gl.QUERY_RESULT_AVAILABLE)) { const bad = gl.getParameter(x.GPU_DISJOINT_EXT) as boolean, ms = (gl.getQueryParameter(this.gq, gl.QUERY_RESULT) as number) / 1e6; gl.deleteQuery(this.gq); this.gq = null; if (!bad && !this.renderer.shadowMap.needsUpdate) this.learn(ms, now); }
      if (!this.gq) { this.gq = gl.createQuery(); this.gqOn = true; gl.beginQuery(x.TIME_ELAPSED_EXT, this.gq!); }
    } else if (this.stats.ms < 90) this.learn(this.stats.ms > 18.6 ? this.stats.ms * 0.9 : 8.5, now);
    this.renderer.render(this.scene, this.camera); this.stats.frames++; if (this.gqOn) { gl.endQuery(x!.TIME_ELAPSED_EXT); this.gqOn = false; }
  }
  private learn(ms: number, now: number): void {
    if (this.skip > 0) { this.skip--; this.ema = 0; return; } this.ema = this.ema ? this.ema * 0.75 + ms * 0.25 : ms; if (now - this.at < 260) return;
    const lo = this.pr > 1.2 ? 0.5 : 0.6, m = this.ema; if (now - this.topAt > 12000) this.top = 1; let v = this.q;
    if (m > 13.6) { v = Math.max(lo, Math.min(this.q - 0.05, this.q * Math.sqrt(12 / m))); if (this.q <= this.top) { this.top = Math.max(lo, this.q - 0.05); this.topAt = now; } } else if (m < 9 && this.q < this.top) v = Math.min(this.top, this.q + 0.1, this.q * Math.sqrt(11.5 / m));
    v = Math.round(v * 20) / 20; if (v !== this.q) { this.q = v; this.at = now; this.ema = 0; }
  }
}

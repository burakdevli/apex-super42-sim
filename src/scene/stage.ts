// Cizici, isik, atolye ortami, kamera. Sahne metre; model koku mm (0.001 olcek).
import { ACESFilmicToneMapping, AmbientLight, BackSide, BoxGeometry, CanvasTexture, Color, DirectionalLight, Fog, FrontSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from 'three';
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
    this.host = host;
    const r = this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = SRGBColorSpace; r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 0.92;
    r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.shadowMap.autoUpdate = false; r.localClippingEnabled = true;
    const bg = new Color(0x14181c); this.scene.background = bg; this.scene.fog = new Fog(bg, 9, 21);
    const pm = new PMREMGenerator(r); this.scene.environment = pm.fromScene(workshop(), 0.015).texture; this.scene.environmentIntensity = 0.95; pm.dispose();
    this.camera = new PerspectiveCamera(34, 1, 0.05, 60);
    this.sun = new DirectionalLight(0xfff4e6, 2.1); this.sun.position.set(3.2, 7.4, 5.2); this.sun.target.position.set(-0.5, 0.7, 0); this.sun.castShadow = true;
    const sc = this.sun.shadow.camera; sc.left = -4.4; sc.right = 3.8; sc.top = 3.2; sc.bottom = -3; sc.near = 1; sc.far = 16; this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.006; this.sun.shadow.radius = 3;
    this.scene.add(this.sun, this.sun.target, new AmbientLight(0xc9d6e2, 0.22));
    this.root.scale.setScalar(0.001); this.scene.add(this.root);
    this.floor();
    const c = this.controls = new OrbitControls(this.camera, canvas);
    c.enableDamping = true; c.dampingFactor = 0.12; c.zoomToCursor = true; c.minDistance = 0.12; c.maxDistance = 9; c.maxPolarAngle = Math.PI * 0.94; c.zoomSpeed = 1.1; c.rotateSpeed = 0.75;
    c.addEventListener('change', () => this.dirty());
    c.addEventListener('start', () => { this.anim = null; });
    const g = r.getContext(), dbg = g.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(dbg ? g.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); this.gpu = gpu;
    const touch = matchMedia('(pointer: coarse)').matches;
    this.setTier(/swiftshader|llvmpipe|software|basic render/i.test(gpu) ? 'hafif' : touch || /intel|mali|adreno/i.test(gpu) ? 'orta' : 'yuksek');
    new ResizeObserver(() => this.resize()).observe(host); this.resize();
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
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, cap)); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.fov = w / h < 1 ? 46 : 34; this.camera.updateProjectionMatrix(); this.dirty(2);
  }
  private floor(): void {
    // Asinmis mavi epoksi zemin (fotograftaki atolye)
    const n = 1024, cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d')!;
    let s = 7; const rnd = (): number => (s = (s * 16807) % 2147483647) / 2147483647;
    x.fillStyle = '#39454a'; x.fillRect(0, 0, n, n);
    const blot = (col: string, k: number, a: number, b: number): void => { for (let i = 0; i < k; i++) { x.globalAlpha = 0.05 + rnd() * 0.16; x.fillStyle = col; x.beginPath(); const cx = rnd() * n, cy = rnd() * n, r = a + rnd() * b; for (let j = 0; j <= 12; j++) { const t = (j / 12) * Math.PI * 2, q = r * (0.5 + rnd() * 0.6); x.lineTo(cx + Math.cos(t) * q, cy + Math.sin(t) * q); } x.fill(); } };
    blot('#1d2a30', 420, 4, 34); blot('#46616c', 420, 3, 26); blot('#55534c', 260, 2, 12); blot('#7b766b', 420, 0.6, 3);
    x.globalAlpha = 0.16; x.strokeStyle = '#8d9aa0'; for (let i = 0; i < 160; i++) { x.lineWidth = 0.3 + rnd() * 0.5; x.beginPath(); const a = rnd() * n, b = rnd() * n; x.moveTo(a, b); x.lineTo(a + (rnd() - 0.5) * 160, b + (rnd() - 0.5) * 60); x.stroke(); } x.globalAlpha = 1;
    const t = new CanvasTexture(cv); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(12, 12); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    const m = new Mesh(new PlaneGeometry(44, 44), new MeshStandardMaterial({ map: t, roughness: 0.66, metalness: 0, envMapIntensity: 0.6 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.name = 'zemin'; this.scene.add(m);
  }

  dirty(n = 1): void { this.want = Math.max(this.want, n); if (!this.raf) this.raf = requestAnimationFrame(this.frame); }
  shadows(): void { this.renderer.shadowMap.needsUpdate = true; this.dirty(); }
  go(v: View, ms = 900, done?: () => void): void {
    const b = new Vector3(...v.p), tb = new Vector3(...v.t);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 0;
    if (ms <= 0) { this.anim = null; this.camera.position.copy(b); this.controls.target.copy(tb); this.controls.update(); this.dirty(3); done?.(); return; }
    this.anim = { t: 0, d: ms, a: this.camera.position.clone(), b, ta: this.controls.target.clone(), tb, done }; this.dirty();
  }
  start(): void { this.dirty(5); }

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
    if (this.want > 0) { this.want--; this.renderer.render(this.scene, this.camera); this.stats.frames++; }
    if (this.want > 0 || again) this.raf = requestAnimationFrame(this.frame);
  };
}

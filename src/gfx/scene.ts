import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { creerSalle, environnement, type Pose, type Salle } from './salle';
import { reglerAniso } from './textures';

export interface Zone { x: number; y: number; w: number; h: number }
export type Toucher = { tags: string[]; point: THREE.Vector3; objet: THREE.Object3D };
/** Scène, caméra fixe et rapprochements. La caméra n'est jamais commandée librement par le joueur. */
export class Scene3D {
  rd: THREE.WebGLRenderer; sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 1, 1, 160); salle: Salle; private comp: EffectComposer; private bloom: UnrealBloomPass;
  zone: Zone = { x: 0, y: 0, w: 1, h: 1 }; private cur = { p: new THREE.Vector3(), c: new THREE.Vector3(), w: 1, h: 1, z: { x: 0, y: 0, w: 1, h: 1 } }; private de = structuredCloneP(this.cur); private vers = structuredCloneP(this.cur); private k = 1; duree = 0.95; haute = true; ombres = true; private ray = new THREE.Raycaster(); private passe: RenderPass; private image = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); /** Autre scène affichée à la place de la pièce (introduction). */ autre: AutreScene | null = null; W = 1; H = 1; /** Volumes de prise élargis, actifs seulement en vue d'ensemble. */ volumes = true;
  constructor(public cv: HTMLCanvasElement) {
    this.rd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); this.rd.shadowMap.enabled = true; this.rd.shadowMap.type = THREE.PCFShadowMap; this.rd.shadowMap.autoUpdate = false; this.rd.toneMapping = THREE.ACESFilmicToneMapping; this.rd.toneMappingExposure = 1.0; reglerAniso(this.rd.capabilities.getMaxAnisotropy());
    this.sc.background = new THREE.Color(0x0b0806); this.sc.environment = environnement(this.rd); this.sc.environmentIntensity = 0.42; this.salle = creerSalle(this.sc);
    this.comp = new EffectComposer(this.rd, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); this.comp.addPass((this.passe = new RenderPass(this.sc, this.cam))); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.55, 1.0); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass());
  }
  taille(w: number, h: number) { this.W = w; this.H = h; const d = Math.min(devicePixelRatio || 1, this.haute ? 1.75 : 1); this.rd.setPixelRatio(d); this.rd.setSize(w, h, false); this.comp.setPixelRatio(d); this.comp.setSize(w, h); this.cam.aspect = w / h; this.autre?.taille(w / h); this.appliquer(); }
  /** Cadre `p` dans la zone libre de l'écran (hors volets et inventaire). */
  aller(p: Pose, zone: Zone, net = false) { this.de = structuredCloneP(this.etat()); this.vers = { p: p.pos.clone(), c: p.cible.clone(), w: p.w, h: p.h, z: { ...zone } }; this.zone = zone; this.k = net ? 1 : 0; if (net) { this.cur = structuredCloneP(this.vers); } this.appliquer(); }
  private etat() { return this.cur; }
  get enMouvement() { return this.k < 1; }
  avancer(dt: number) { if (this.k >= 1) return false; this.k = Math.min(1, this.k + dt / this.duree); const e = this.k < 0.5 ? 4 * this.k ** 3 : 1 - (-2 * this.k + 2) ** 3 / 2, l = (a: number, b: number) => a + (b - a) * e, A = this.de, B = this.vers; this.cur = { p: A.p.clone().lerp(B.p, e), c: A.c.clone().lerp(B.c, e), w: l(A.w, B.w), h: l(A.h, B.h), z: { x: l(A.z.x, B.z.x), y: l(A.z.y, B.z.y), w: l(A.z.w, B.z.w), h: l(A.z.h, B.z.h) } }; this.appliquer(); return true; }
  appliquer() {
    const { p, c, w, h, z } = this.cur, D = p.distanceTo(c), W = this.W, H = this.H; if (!D) return; this.cam.position.copy(p); this.cam.up.set(0, 1, 0); this.cam.lookAt(c);
    const t = Math.max((h / 2 / D) * (H / Math.max(80, z.h)), (w / 2 / D) * (H / Math.max(80, z.w)), 0), plein = Math.max(h / 2 / D, (w / 2 / D) * (H / W)), tb = Math.min(t, plein * 2.1); this.cam.fov = Math.min(100, (2 * Math.atan(tb) * 180) / Math.PI); this.cam.setViewOffset(W, H, -(z.x + z.w / 2 - W / 2), -(z.y + z.h / 2 - H / 2), W, H); this.cam.updateMatrixWorld();
  }
  ndc(x: number, y: number) { return new THREE.Vector2((x / this.W) * 2 - 1, 1 - (y / this.H) * 2); }
  rayon(x: number, y: number) { this.ray.setFromCamera(this.ndc(x, y), this.cam); return this.ray.ray; }
  /** Premier objet réellement visible sous le pointeur : un couvercle fermé arrête le rayon. */
  toucher(x: number, y: number, racine: THREE.Object3D = this.sc, filtre?: (t: string[]) => boolean): Toucher | null {
    this.rayon(x, y); for (const h of this.ray.intersectObject(racine, true)) { let o: THREE.Object3D | null = h.object, vis = true; const tags: string[] = []; while (o) { if (!o.visible) vis = false; if (o.userData.tag) tags.push(o.userData.tag); o = o.parent; } if (!vis || (h.object as any).isSprite || (h.object.userData.volume && !this.volumes)) continue; if (filtre && !filtre(tags)) continue; return { tags, point: h.point, objet: h.object }; } return null;
  }
  plan(x: number, y: number, hauteur: number) { const r = this.rayon(x, y), q = new THREE.Vector3(); return r.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -hauteur), q); }
  ecran(p: THREE.Vector3) { const q = p.clone().project(this.cam); return { x: ((q.x + 1) / 2) * this.W, y: ((1 - q.y) / 2) * this.H }; }
  salir() { this.rd.shadowMap.needsUpdate = true; }
  rendre() { if (this.haute) this.comp.render(); else this.rd.render(this.autre?.sc ?? this.sc, this.autre?.cam ?? this.cam); }
  montrerAutre(a: AutreScene | null) { this.autre = a; a?.taille(this.W / this.H); this.passe.scene = a?.sc ?? this.sc; this.passe.camera = a?.cam ?? this.cam; this.salir(); }
  /** Image de la pièce vue par `cam`, sans refaire ses ombres (rien n'y bouge). */
  photo(cam: THREE.Camera = this.cam, ombres = false) { const d = this.rd.getPixelRatio(); this.image.setSize(Math.round(this.W * d), Math.round(this.H * d)); this.rd.shadowMap.needsUpdate = ombres; this.rd.setRenderTarget(this.image); this.rd.render(this.sc, cam); this.rd.setRenderTarget(null); this.salir(); return this.image.texture; }
  /** Vignette d'inventaire : le véritable modèle, photographié à part. */
  vignette(o: THREE.Object3D, n = 160): string {
    const s = new THREE.Scene(); s.environment = this.sc.environment; s.environmentIntensity = 0.6; const L = new THREE.DirectionalLight(0xfff0d8, 1.7); L.position.set(-2, 5, 3); s.add(L, new THREE.HemisphereLight(0xffffff, 0x806040, 0.5)); const pr = o.parent, sp = o.position.clone(), sr = o.rotation.clone(), vi = o.visible; o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); s.add(o); s.updateMatrixWorld(true);
    const b = new THREE.Box3(); o.traverseVisible((m) => { if ((m as THREE.Mesh).isMesh && !((m as THREE.Mesh).material as THREE.Material & { visible: boolean }).depthWrite === false && ((m as THREE.Mesh).material as THREE.Material).visible !== false) b.expandByObject(m); }); const c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2 || 1, cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100); cam.position.copy(c).add(new THREE.Vector3(0.12, 1.15, 0.95).normalize().multiplyScalar(r * 4.4)); cam.lookAt(c);
    const rt = new THREE.WebGLRenderTarget(n, n, { samples: 4, colorSpace: THREE.SRGBColorSpace }), buf = new Uint8Array(n * n * 4), al = this.rd.getClearAlpha(); this.rd.setRenderTarget(rt); this.rd.setClearAlpha(0); this.rd.clear(); this.rd.render(s, cam); this.rd.readRenderTargetPixels(rt, 0, 0, n, n, buf); this.rd.setRenderTarget(null); this.rd.setClearAlpha(al); rt.dispose(); s.environment = null; pr ? pr.add(o) : s.remove(o); o.position.copy(sp); o.rotation.copy(sr); o.visible = vi;
    const k = document.createElement('canvas'); k.width = k.height = n; const x = k.getContext('2d')!, im = x.createImageData(n, n); for (let j = 0; j < n; j++) im.data.set(buf.subarray((n - 1 - j) * n * 4, (n - j) * n * 4), j * n * 4); for (let i = 0; i < im.data.length; i += 4) for (let q = 0; q < 3; q++) im.data[i + q] = 255 * Math.pow(im.data[i + q] / 255, 1 / 2.2); x.putImageData(im, 0, 0); return k.toDataURL();
  }
}
export interface AutreScene { sc: THREE.Scene; cam: THREE.PerspectiveCamera; taille(a: number): void }
type Cur = { p: THREE.Vector3; c: THREE.Vector3; w: number; h: number; z: Zone };
function structuredCloneP(c: Cur): Cur { return { p: c.p.clone(), c: c.c.clone(), w: c.w, h: c.h, z: { ...c.z } }; }

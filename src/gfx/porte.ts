import * as THREE from 'three';
import { bloc, boule, groupe, mesh, M, moulure, tige, tour } from './mat';
import { creerCle } from './serrures';
import { bruit, texDe, toile } from './textures';

const PI = Math.PI, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), doux = (k: number) => k * k * (3 - 2 * k), borne = (k: number) => Math.min(1, Math.max(0, k));
const SER = v(3.75, 9.2, 0.5), MAIN = v(0.9, 8.75, 4.2), ECH = 2.7;
/** Porte de l'atelier, scène à part avec ses propres lumières. Par l'ouverture, on voit une image de la véritable pièce. */
export class Porte {
  sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 1, 0.1, 120); cle = groupe(); private axe: THREE.Group; private battant = groupe(); private feu: THREE.PointLight; private lanterne: THREE.PointLight; private flamme: THREE.Mesh; private lueur: THREE.MeshBasicMaterial; private passage: THREE.ShaderMaterial; private asp = 1;
  /** 0 vue large, 1 devant la serrure. */ approche = 0; /** Clé : 0 en main, 1 dans la serrure. */ entree = 0; tour = 0; ouverture = 0; /** Position de la clé tenue par le joueur. */ main = MAIN.clone(); private t = 0;
  constructor(env: THREE.Texture | null, photo: THREE.Texture) {
    const s = this.sc; s.background = new THREE.Color(0x060403); s.environment = env; s.environmentIntensity = 0.16;
    /* mur, encadrement et sol */
    const mur = M.pierre; for (const q of [bloc(26, 34, 1.2, mur, -18.1, 15, -0.5, 0.02, 0.12), bloc(26, 34, 1.2, mur, 18.1, 15, -0.5, 0.02, 0.12), bloc(10.4, 12, 1.2, mur, 0, 26.1, -0.5, 0.02, 0.12)]) s.add(q);
    for (const c of [-1, 1]) s.add(bloc(1.1, 20.4, 1.5, M.boiserie, c * 5.6, 10.1, -0.1, 0.1), bloc(0.4, 20.4, 0.5, M.boiserie, c * 6.2, 10.1, 0.35, 0.08), bloc(1.7, 1.9, 2, M.boiserie, c * 5.75, 0.9, 0, 0.1)); s.add(bloc(12.8, 1.2, 1.6, M.boiserie, 0, 20.7, -0.1, 0.1), moulure(14, 0.8, 1, M.boiserie, 0, 21.3, 0.2)); s.add(bloc(11, 0.24, 2.4, M.pierre, 0, 0.0, 0.2, 0.06));
    const sol = mesh(new THREE.PlaneGeometry(60, 40), M.parquet, 0, 0, 14, false); sol.rotation.x = -PI / 2; s.add(sol);
    /* battant */
    const b = this.battant, D = bloc(9.9, 19.9, 0.5, M.noyer, 4.95, 10.05, 0, 0.05, 0.12); b.position.set(-4.95, 0, 0); b.add(D);
    for (const [x, y, w, h] of [[2.7, 15.7, 3.3, 6.2], [7.2, 15.7, 3.3, 6.2], [2.7, 4.1, 3.3, 5.6], [7.2, 4.1, 3.3, 5.6]]) { for (const e of [-1, 1]) b.add(bloc(w + 0.3, 0.3, 0.3, M.noyer, x, y + (e * h) / 2, 0.3, 0.12), bloc(0.3, h + 0.3, 0.3, M.noyer, x + (e * w) / 2, y, 0.3, 0.12)); b.add(bloc(w - 0.9, h - 0.9, 0.34, M.noyer, x, y, 0.25, 0.16, 0.14)); }
    for (const y of [3, 10, 17]) b.add(bloc(2.6, 0.5, 0.12, M.fer, 1.3, y, 0.5, 0.05), boule(0.13, M.fer, 0.5, y, 0.57), boule(0.13, M.fer, 2.1, y, 0.57));
    /* plaque, serrure et poignée */
    { const c = toile(1024, 200), x = c.getContext('2d')!; x.clearRect(0, 0, 1024, 200); x.textAlign = 'center'; x.font = '400 92px "IM Fell English"'; x.fillStyle = 'rgba(255,240,200,.5)'; x.fillText('Leonhard Euler', 513, 128); x.fillStyle = '#2b1808'; x.fillText('Leonhard Euler', 512, 125); const t = mesh(new THREE.PlaneGeometry(4.1, 0.8), new THREE.MeshStandardMaterial({ map: texDe(c), transparent: true, roughness: 0.7 }), 4.95, 10.0, 0.36, false); b.add(bloc(4.3, 1.05, 0.14, M.laiton, 4.95, 10.0, 0.27, 0.06), t); for (const e of [-1, 1]) b.add(boule(0.07, M.laiton, 4.95 + e * 2.0, 10.0, 0.34)); }
    const X = SER.x + 4.95; b.add(bloc(1.25, 3.5, 0.16, M.laiton, X, 9.9, 0.32, 0.07), bloc(1.0, 3.2, 0.08, M.laiton, X, 9.9, 0.41, 0.04)); for (const e of [8.4, 11.4]) b.add(boule(0.08, M.fer, X, e, 0.46));
    { const q = new THREE.Shape(); q.absarc(0, 0.12, 0.17, -PI * 0.3, PI * 1.3, false); q.lineTo(-0.15, -0.42); q.lineTo(0.15, -0.42); const r = tour([[0.24, 0], [0.34, 0], [0.34, 0.06], [0.24, 0.06]], M.laiton); r.rotation.x = PI / 2; r.position.set(X, SER.y + 0.1, 0.44); b.add(r, mesh(new THREE.ShapeGeometry(q), new THREE.MeshBasicMaterial({ color: 0x1a0b04 }), X, SER.y, 0.465, false)); }
    { const p = tour([[0, 0], [0.24, 0], [0.16, 0.15], [0.14, 0.5], [0.36, 0.7], [0.46, 0.95], [0.34, 1.2], [0, 1.28]], M.laiton); p.rotation.x = PI / 2; p.position.set(X, 10.75, 0.42); b.add(p); } s.add(b);
    /* lanterne */
    const L = groupe(); L.position.set(-8.3, 13.4, 1.9); L.add(bloc(0.25, 0.25, 2, M.fer, 0, 2.35, -0.9, 0.05), tige(0.05, 0.7, M.fer, 0, 2.0, 0), tour([[0, 1.85], [0.25, 1.7], [0.85, 1.25], [0.85, 1.15], [0, 1.15]], M.fer), tour([[0, -1.1], [0.8, -1.1], [0.8, -0.95], [0, -0.95]], M.fer)); for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; L.add(tige(0.05, 2.15, M.fer, Math.cos(a) * 0.75, 0.1, Math.sin(a) * 0.75)); } L.add(tige(0.2, 0.9, M.cire, 0, -0.5, 0)); this.flamme = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 2.9, 0.9) })); this.flamme.scale.y = 2.3; this.flamme.position.y = 0.25; L.add(this.flamme); L.traverse((o) => (o.castShadow = false)); s.add(L);
    this.lanterne = new THREE.PointLight(0xffa055, 150, 60, 1.6); this.lanterne.position.set(-7.6, 13.9, 3.9); this.lanterne.castShadow = true; this.lanterne.shadow.mapSize.set(1024, 1024); this.lanterne.shadow.bias = -0.003; this.lanterne.shadow.normalBias = 0.05; s.add(this.lanterne); const doucement = new THREE.PointLight(0xffc890, 42, 30, 1.6); doucement.position.set(3, 13, 12); s.add(doucement, new THREE.HemisphereLight(0x7486a8, 0x2a170c, 0.35));
    this.feu = new THREE.PointLight(0xff9440, 0, 50, 1.4); this.feu.position.set(3, 12, -11); s.add(this.feu); this.lueur = new THREE.MeshBasicMaterial({ color: 0xffffff }); s.add(mesh(new THREE.PlaneGeometry(9.8, 0.1), this.lueur, 0, 0.17, 0.5, false));
    /* la pièce, vue par l'ouverture : image prise à l'instant, calée sur l'écran pour que le passage soit sans raccord */
    this.passage = new THREE.ShaderMaterial({ uniforms: { im: { value: photo }, k: { value: 1 } }, vertexShader: 'varying vec4 q;void main(){q=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=q;}', fragmentShader: 'uniform sampler2D im;uniform float k;varying vec4 q;void main(){gl_FragColor=vec4(texture2D(im,q.xy/q.w*.5+.5).rgb*k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); const ecran = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), this.passage); ecran.position.set(0, 10, -12); s.add(ecran);
    /* clé */
    const k = creerCle('cle2'); k.scale.setScalar(ECH); this.axe = groupe(k); this.cle.add(this.axe); s.add(this.cle); this.maj(0);
  }
  taille(a: number) { this.asp = a; this.maj(0); }
  /** Point visé par la clé, dans le plan parallèle à la porte. */
  tenir(x: number, y: number) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), this.cam); const q = new THREE.Vector3(); if (r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -MAIN.z), q)) this.main.set(THREE.MathUtils.clamp(q.x, -4, 8), THREE.MathUtils.clamp(q.y, 5, 13), MAIN.z); }
  rendreMain() { this.main.copy(MAIN); }
  ecran(p: THREE.Vector3) { return p.clone().project(this.cam); }
  get serrure() { return SER; }
  maj(dt: number) {
    this.t += dt; const t = this.t, c = this.cam, a = doux(borne(this.approche)), o = borne(this.ouverture), e = doux(borne(this.entree)), large = Math.max(1, 1.25 / this.asp), W0 = v(1.6, 9.5, 33 * large), W1 = v(1.7, 10.1, 13.2 * large), fin = v(0, 10, -4);
    const q = doux(borne((o - 0.16) / 0.84)), pos = W0.lerp(W1, a).lerp(fin, q); pos.x += Math.sin(t * 0.35) * 0.1 * (1 - q); pos.y += Math.sin(t * 0.5) * 0.06 * (1 - q); c.position.copy(pos); c.lookAt(v(-4.4, 9.6, 0).lerp(v(2.4, 8.9, 0), a).lerp(v(0, 10, -30), doux(borne(o / 0.6)))); c.aspect = this.asp; c.fov = 40; c.updateProjectionMatrix(); c.updateMatrixWorld();
    const n = bruit(t * 4.2, 3) * 0.6 + bruit(t * 9.5, 9) * 0.4; this.lanterne.intensity = 130 + 55 * n; this.flamme.scale.set(1, 2 + 0.7 * n, 1); this.flamme.position.y = 0.22 + 0.05 * n;
    this.battant.rotation.y = 1.95 * doux(borne(o / 0.8)); this.feu.intensity = 230 * doux(borne(o * 3)) * (1 - 0.5 * q); this.passage.uniforms.k.value = 0.55 + 0.45 * doux(borne(o * 1.4)); this.lueur.color.setRGB(3.2 + n, 1.35 + 0.4 * n, 0.4);
    if (o > 0) { if (this.cle.parent !== this.battant) this.battant.attach(this.cle); return; } if (this.cle.parent !== this.sc) { this.sc.add(this.cle); this.cle.rotation.set(0, 0, 0); this.cle.scale.setScalar(1); }
    const pris = v(SER.x, SER.y + 0.1, 0.5 + 0.34 * ECH), appui = pris.clone().setZ(3.4), k1 = Math.min(1, e / 0.55), k2 = borne((e - 0.55) / 0.45), p = this.main.clone().lerp(appui, doux(k1)).lerp(pris, doux(k2)); p.y += Math.sin(t * 1.3) * 0.07 * (1 - k1); this.cle.position.copy(p); this.axe.rotation.y = -0.35 - (PI / 2 - 0.35) * doux(k1) + Math.sin(t * 0.9) * 0.08 * (1 - k1); this.cle.rotation.z = -1.5 * doux(borne(this.tour)) + 0.18 * (1 - k1);
  }
}

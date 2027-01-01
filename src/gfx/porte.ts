import * as THREE from 'three';
import { bloc, boule, groupe, mesh, M, moulure, tige, tour } from './mat';
import { creerCle } from './serrures';
import { bruit, texDe, toile } from './textures';

const PI = Math.PI, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), doux = (k: number) => k * k * (3 - 2 * k), borne = (k: number) => Math.min(1, Math.max(0, k));
const SER = v(3.75, 9.2, 0.5), ECH = 1.9, CLOU = v(8.35, 11.3, 0.1), PENDUE = v(CLOU.x, CLOU.y - ECH * 0.66, 0.5), TENUE = 2.6;
/** Distance entre la porte et l'origine de la pièce : la porte est au fond, derrière le point de vue du jeu. */
const RECUL = 58, FIN = v(0, 25.5, 42.5 - RECUL), VISE = v(0, 7, 4 - RECUL);
const Q = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), Q_PENDUE = Q(0, 0.12, PI / 2), Q_MAIN = Q(0.1, -0.9, 0.25), Q_SERRURE = Q(0, -PI / 2, 0);
/** Porte de l'atelier, scène à part avec ses propres lumières. Par l'ouverture, on voit la véritable pièce, filmée à chaque image par la même caméra. */
export class Porte {
  sc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 1, 0.1, 120); /** La même caméra, dans le repère de la pièce. */ camPiece = new THREE.PerspectiveCamera(40, 1, 1, 160); cle = groupe(); private battant = groupe(); private bouton = groupe(); private feu: THREE.PointLight; private lanterne: THREE.PointLight; private flamme: THREE.Mesh; private lueur: THREE.MeshBasicMaterial; private passage: THREE.Mesh; private asp = 1; /** Champ final, celui du jeu. */ champ = 35;
  /** 0 vue large, 1 devant la serrure. */ approche = 0; /** Clé : 0 pendue ou en main, 1 dans la serrure. */ entree = 0; tour = 0; poignee = 0; ouverture = 0; /** Avancée du joueur, de la serrure au point de vue du jeu. */ marche = 0; /** Clé tenue par le joueur. */ tenue = false; main = PENDUE.clone(); private p0 = PENDUE.clone(); private q0 = Q_PENDUE.clone(); private t = 0;
  constructor(env: THREE.Texture | null, photo: THREE.Texture) {
    const s = this.sc; s.background = new THREE.Color(0x060403); s.environment = env; s.environmentIntensity = 0.2;
    /* mur tapissé et lambrissé, encadrement et sol : le même couloir que la pièce */
    const pan = (w: number, h: number, x: number, y: number) => { const G = new THREE.PlaneGeometry(w, h), u = G.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) * w) / 7, (u.getY(i) * h) / 7); s.add(mesh(G, M.damas, x, y, 0.1, false)); };
    for (const c of [-1, 1]) { const X = c * 26.1; pan(41, 27, X, 20.5); s.add(bloc(41, 40, 1.1, M.boiserie, X, 14, -0.5, 0.02), bloc(41, 7, 0.2, M.boiserie, X, 3.5, 0.12, 0.02), moulure(41, 0.5, 0.45, M.boiserie, X, 6.8, 0.18), moulure(41, 0.9, 0.35, M.boiserie, X, 0, 0.2)); for (let i = 0; i < 8; i++) { const x = c * (9.2 + i * 4.8); for (const y of [1.6, 5.9]) s.add(bloc(3.9, 0.14, 0.12, M.boiserie, x, y, 0.25, 0.04)); for (const e of [-1, 1]) s.add(bloc(0.14, 4.4, 0.12, M.boiserie, x + e * 1.95, 3.75, 0.25, 0.04)); } } pan(11.4, 13, 0, 27); s.add(bloc(11.4, 13, 1.1, M.boiserie, 0, 27, -0.5, 0.02));
    for (const c of [-1, 1]) s.add(bloc(1.1, 20.4, 1.5, M.boiserie, c * 5.6, 10.1, -0.1, 0.1), bloc(0.4, 20.4, 0.5, M.boiserie, c * 6.2, 10.1, 0.35, 0.08), bloc(1.7, 1.9, 2, M.boiserie, c * 5.75, 0.9, 0, 0.1)); s.add(bloc(12.8, 1.2, 1.6, M.boiserie, 0, 20.7, -0.1, 0.1), moulure(14, 0.8, 1, M.boiserie, 0, 21.3, 0.2)); s.add(bloc(11, 0.14, 1.9, M.chene, 0, 0.02, -0.2, 0.06));
    { const G = new THREE.PlaneGeometry(90, 40), u = G.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 2.9, u.getX(i) * 5.6); const sol = mesh(G, M.parquet, 0, 0, 19.2, false); sol.rotation.x = -PI / 2; s.add(sol); }
    /* battant */
    const b = this.battant, D = bloc(9.9, 19.9, 0.5, M.noyer, 4.95, 10.05, 0, 0.05); b.position.set(-4.95, 0, 0); b.add(D);
    for (const [x, y, w, h] of [[2.7, 15.7, 3.3, 6.2], [7.2, 15.7, 3.3, 6.2], [2.7, 4.1, 3.3, 5.6], [7.2, 4.1, 3.3, 5.6]]) { for (const e of [-1, 1]) b.add(bloc(w + 0.3, 0.3, 0.3, M.noyer, x, y + (e * h) / 2, 0.3, 0.12), bloc(0.3, h + 0.3, 0.3, M.noyer, x + (e * w) / 2, y, 0.3, 0.12)); b.add(bloc(w - 0.9, h - 0.9, 0.34, M.noyer, x, y, 0.25, 0.16)); }
    /* plaque, serrure et poignée */
    { const c = toile(1024, 200), x = c.getContext('2d')!; x.clearRect(0, 0, 1024, 200); x.textAlign = 'center'; x.font = '400 92px "IM Fell English"'; x.fillStyle = 'rgba(255,240,200,.5)'; x.fillText('Leonhard Euler', 513, 128); x.fillStyle = '#2b1808'; x.fillText('Leonhard Euler', 512, 125); const t = mesh(new THREE.PlaneGeometry(4.1, 0.8), new THREE.MeshStandardMaterial({ map: texDe(c), transparent: true, roughness: 0.7 }), 4.95, 10.0, 0.36, false); b.add(bloc(4.3, 1.05, 0.14, M.laiton, 4.95, 10.0, 0.27, 0.06), t); for (const e of [-1, 1]) b.add(boule(0.07, M.laiton, 4.95 + e * 2.0, 10.0, 0.34)); }
    const X = SER.x + 4.95; b.add(bloc(1.25, 3.5, 0.16, M.laiton, X, 9.9, 0.32, 0.07), bloc(1.0, 3.2, 0.08, M.laiton, X, 9.9, 0.41, 0.04)); for (const e of [8.4, 11.4]) b.add(boule(0.08, M.fer, X, e, 0.46));
    { const q = new THREE.Shape(); q.absarc(0, 0.12, 0.17, -PI * 0.3, PI * 1.3, false); q.lineTo(-0.15, -0.42); q.lineTo(0.15, -0.42); const r = tour([[0.24, 0], [0.34, 0], [0.34, 0.06], [0.24, 0.06]], M.laiton); r.rotation.x = PI / 2; r.position.set(X, SER.y + 0.1, 0.44); b.add(r, mesh(new THREE.ShapeGeometry(q), new THREE.MeshBasicMaterial({ color: 0x1a0b04 }), X, SER.y, 0.465, false)); }
    { const p = tour([[0, 0], [0.24, 0], [0.16, 0.15], [0.14, 0.5], [0.36, 0.7], [0.46, 0.95], [0.34, 1.2], [0, 1.28]], M.laiton); p.rotation.x = PI / 2; this.bouton.add(p, bloc(0.1, 0.34, 0.06, M.laiton, 0, 0, 1.28, 0.03)); this.bouton.position.set(X, 10.75, 0.42); b.add(this.bouton); } s.add(b);
    /* lanterne */
    const L = groupe(); L.position.set(-8.3, 13.4, 1.9); L.add(bloc(0.25, 0.25, 2, M.fer, 0, 2.35, -0.9, 0.05), tige(0.05, 0.7, M.fer, 0, 2.0, 0), tour([[0, 1.85], [0.25, 1.7], [0.85, 1.25], [0.85, 1.15], [0, 1.15]], M.fer), tour([[0, -1.1], [0.8, -1.1], [0.8, -0.95], [0, -0.95]], M.fer)); for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; L.add(tige(0.05, 2.15, M.fer, Math.cos(a) * 0.75, 0.1, Math.sin(a) * 0.75)); } L.add(tige(0.2, 0.9, M.cire, 0, -0.5, 0)); this.flamme = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 2.9, 0.9) })); this.flamme.scale.y = 2.3; this.flamme.position.y = 0.25; L.add(this.flamme); L.traverse((o) => (o.castShadow = false)); s.add(L);
    this.lanterne = new THREE.PointLight(0xffa055, 150, 60, 1.6); this.lanterne.position.set(-7.6, 13.9, 3.9); this.lanterne.castShadow = true; this.lanterne.shadow.mapSize.set(1024, 1024); this.lanterne.shadow.bias = -0.003; this.lanterne.shadow.normalBias = 0.05; s.add(this.lanterne); const doucement = new THREE.PointLight(0xffc890, 130, 42, 1.6); doucement.position.set(10, 15, 13); s.add(doucement, new THREE.HemisphereLight(0x7486a8, 0x2a170c, 0.35));
    this.feu = new THREE.PointLight(0xff9440, 0, 50, 1.4); this.feu.position.set(-1, 14, -15); s.add(this.feu); this.lueur = new THREE.MeshBasicMaterial({ color: 0xffffff }); s.add(mesh(new THREE.PlaneGeometry(9.8, 0.06), this.lueur, 0, 0.12, 0.3, false));
    /* la pièce, vue par l'ouverture : tout ce que le couloir ne cache pas */
    this.passage = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { im: { value: photo } }, vertexShader: 'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,.99999,1.);}', fragmentShader: 'uniform sampler2D im;varying vec2 q;void main(){gl_FragColor=vec4(texture2D(im,q).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.passage.frustumCulled = false; s.add(this.passage);
    /* clé pendue à son clou, à côté de la porte */
    { const c = tige(0.05, 0.75, M.fer, CLOU.x, CLOU.y, 0.45); c.rotation.x = PI / 2 - 0.2; s.add(c, boule(0.1, M.fer, CLOU.x, CLOU.y + 0.08, 0.82)); const e = tour([[0, 0], [0.24, 0], [0.2, 0.08], [0, 0.1]], M.fer); e.rotation.x = PI / 2; e.position.set(CLOU.x, CLOU.y, 0.1); s.add(e); }
    const k = creerCle('cle2'); k.scale.setScalar(ECH); this.cle.add(k); s.add(this.cle); this.remettre();
  }
  remettre() { this.approche = this.entree = this.tour = this.poignee = this.ouverture = this.marche = 0; this.sc.add(this.cle); this.rendreMain(); this.cle.position.copy(PENDUE); this.cle.quaternion.copy(Q_PENDUE); this.cle.scale.setScalar(1); this.maj(0); }
  taille(a: number) { this.asp = a; this.maj(0); }
  /** Point visé par la clé, dans un plan parallèle à la porte. */
  tenir(x: number, y: number) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), this.cam); const q = new THREE.Vector3(); if (r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -TENUE), q)) { this.tenue = true; this.main.set(THREE.MathUtils.clamp(q.x, -3, 11), THREE.MathUtils.clamp(q.y, 5, 14), TENUE); } }
  rendreMain() { this.tenue = false; this.main.copy(PENDUE); }
  ecran(p: THREE.Vector3) { return p.clone().project(this.cam); }
  get serrure() { return SER; }
  /** La pièce est-elle visible ? */ get ouverte() { return this.ouverture > 0; }
  private chemin = new THREE.CatmullRomCurve3([v(0, 0, 0), v(1.2, 14, 10), v(0, 15, 1.5), v(0, 16.6, -7), FIN], false, 'centripetal'); private regard = new THREE.CatmullRomCurve3([v(0, 0, 0), v(1.6, 11.8, -4), v(0, 11.2, -30), v(0, 9.5, -46), VISE], false, 'centripetal');
  maj(dt: number) {
    this.t += dt; const t = this.t, c = this.cam, a = doux(borne(this.approche)), o = doux(borne(this.ouverture)), m = borne(this.marche), e = m * m * m * (m * (6 * m - 15) + 10), large = Math.max(1, 1.35 / this.asp);
    /* le joueur : d'abord face à la serrure, puis quelques pas à hauteur d'yeux, puis le point de vue du jeu */
    const pos = v(1.6, 11.5, 33 * large).lerp(v(4.4, 11.2, 11.6 * large), a), but = v(-4.4, 9.8, 0).lerp(v(5.3, 9.6, 0), a); if (m > 0) { this.chemin.points[0].copy(pos); this.regard.points[0].copy(but); this.chemin.getPoint(e, pos); this.regard.getPoint(e, but); const pas = Math.sin(PI * m) ** 2, f = m * PI * 5; pos.y -= 0.16 * pas * Math.abs(Math.sin(f)); pos.x += 0.1 * pas * Math.sin(f); }
    const calme = 1 - e; pos.x += Math.sin(t * 0.45) * 0.05 * calme; pos.y += Math.sin(t * 0.8) * 0.045 * calme; c.position.copy(pos); c.lookAt(but); c.aspect = this.asp; c.fov = 40 + (this.champ - 40) * e + 9 * Math.sin(PI * e); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const q = this.camPiece; q.position.copy(pos); q.position.z += RECUL; q.quaternion.copy(c.quaternion); q.fov = c.fov; q.aspect = c.aspect; q.updateProjectionMatrix(); q.updateMatrixWorld(); this.passage.visible = this.ouverture > 0;
    const n = bruit(t * 4.2, 3) * 0.6 + bruit(t * 9.5, 9) * 0.4; this.lanterne.intensity = 130 + 45 * n; this.flamme.scale.set(1, 2 + 0.7 * n, 1); this.flamme.position.y = 0.22 + 0.05 * n;
    this.battant.rotation.y = 1.9 * o; this.bouton.rotation.z = -1.1 * doux(borne(this.poignee)) * (1 - doux(borne(this.ouverture * 2))); this.feu.intensity = 60 * o; this.lueur.color.setRGB(1.5 + 0.5 * n, 0.62 + 0.2 * n, 0.2).multiplyScalar(1 - o);
    if (this.ouverture > 0) { if (this.cle.parent !== this.battant) this.battant.attach(this.cle); return; }
    const k = this.cle; if (this.entree <= 0) { const f = 1 - Math.exp(-dt * 14); k.position.lerp(this.main, f); k.quaternion.slerp(this.tenue ? Q_MAIN : Q_PENDUE, f); this.p0.copy(k.position); this.q0.copy(k.quaternion); return; }
    const pris = v(SER.x, SER.y + 0.1, 0.5 + 0.34 * ECH), appui = pris.clone().setZ(2.9), k1 = doux(borne(this.entree / 0.62)), k2 = doux(borne((this.entree - 0.62) / 0.38)); k.position.copy(this.p0).lerp(appui, k1); k.position.z += Math.sin(PI * k1) * 0.9; k.position.lerp(pris, k2); k.quaternion.copy(this.q0).slerp(Q_SERRURE, k1).premultiply(Q(0, 0, -1.5 * doux(borne(this.tour))));
  }
}

import * as THREE from 'three';
import { CONTENANTS, type BoxId, type ItemId } from '../data';
import { bloc, boule, groupe, mesh, M, moulure, tige, tour, contact } from './mat';
import { creerSerrure, type Serrure } from './serrures';

const PI = Math.PI;
export const TU = 0.35; // une unité de tangram, en décimètres
/** Contenant : corps creux, couvercle articulé, contenu réellement posé à l'intérieur. */
export interface Boite { id: BoxId; g: THREE.Group; w: number; h: number; d: number; dedans: THREE.Group; serrures: Serrure[]; regler(ouvert: boolean, net?: boolean): void; refus(): void; maj(dt: number): boolean; readonly t: number }
interface Style { w: number; h: number; d: number; ep?: number; fond?: number; couv?: number; corps: keyof typeof M; garniture?: keyof typeof M; metal?: keyof typeof M; genre?: 'coffret' | 'mallette' | 'coffre' | 'livre'; echelleSerrure?: number; /** ouverture du couvercle, en radians */ angle?: number }
export const STYLES: Partial<Record<BoxId, Style>> = {
  mallette: { w: 7.6, h: 1.9, d: 4.8, corps: 'cuirBrun', garniture: 'velours', genre: 'mallette' },
  boxPlots: { w: 2.1, h: 0.72, d: 1.75, corps: 'noyer', garniture: 'veloursBleu' },
  boxDouble: { w: 2.1, h: 0.85, d: 1.35, corps: 'acajou', garniture: 'velours', metal: 'fer' },
  coffre: { w: 8.6, h: 4.1, d: 6.2, ep: 0.24, fond: 1.9, couv: 1.15, corps: 'chene', garniture: 'lin', metal: 'fer', genre: 'coffre' },
  boxHeure: { w: 5.3, h: 1.42, d: 5.45, corps: 'merisier', garniture: 'veloursBleu' },
  boxCarres: { w: 4.65, h: 1.0, d: 3.75, ep: 0.13, corps: 'buis', garniture: 'velours', metal: 'fer' },
  livre: { w: 1.35, h: 0.44, d: 1.12, ep: 0.06, couv: 0.07, corps: 'cuirRouge', garniture: 'velours', genre: 'livre', echelleSerrure: 0.62 },
  ponts: { w: 9.4, h: 1.75, d: 4.7, corps: 'cuirVert', garniture: 'lin', genre: 'mallette' },
  boxBois: { w: 2.1, h: 0.6, d: 2.05, ep: 0.08, corps: 'chene', garniture: 'veloursBleu', metal: 'fer' },
  finale: { w: 5.7, h: 1.6, d: 3.9, corps: 'cuirNoir', garniture: 'velours', genre: 'mallette', angle: 1.5 },
  boxEcrits: { w: 1.95, h: 0.8, d: 1.45, corps: 'ebene', garniture: 'velours' },
};
/** Position du contenu dans le repère intérieur : x, z, rotation, hauteur. */
export const RANGEMENT: Partial<Record<BoxId, Partial<Record<ItemId, [number, number, number?, number?]>>>> = {
  mallette: { boxPlots: [-2.5, -1.15], boxDouble: [-2.5, 0.85], carre: [-0.15, -1.05], tetra: [-0.95, 0.85], cube: [-0.05, 1.45], octa: [0.65, 0.75], sachet: [-0.95, 1.65], patrons: [2.35, -1.2, 0.05], page9: [2.3, 0.75, 1.53], billet: [2.45, -0.25, -0.16, 0.03] },
  boxPlots: { anamorphose: [0, 0, 0.04] }, boxDouble: { cle1: [0, 0, 0.3] },
  coffre: { boxHeure: [-1.25, 0], f56: [2.7, -1.35, 0.08], cle2: [2.6, 0.35, -0.3], s2: [2.65, 1.15, 0.06], s5: [2.7, 1.55, -0.04], s7: [2.6, 1.98, 0.05] },
  boxHeure: { boxCarres: [0, -0.62], plat2: [-1.35, 1.85], A1: [0.35, 1.6, 0.3], A2: [0.75, 2.0, 0.1], B1: [1.45, 1.6, -0.2], B2: [1.75, 2.1, 0.15] },
  boxCarres: { plat6: [-0.92, -0.45], P: [-0.92, 1.2, 0.03], livre: [1.4, -1.05], C: [1.35, 0.05, 0.06], D: [1.35, 0.95, 1.52] },
  livre: { pascal: [0, 0, 0.05], demi1: [0.02, 0.02, -0.12, 0.03] },
  ponts: { maquette: [-2.05, 0], page7: [1.2, 0, 0.05], boxBois: [3.2, -1.0], cylindre: [3.2, 0.55], bocal: [3.75, 1.45], jetonPi: [2.3, 1.45] },
  bocal: { jetonPhi: [0, 0.1, 0.1, 0.62], pontAmovible: [0, -0.12, 0.5, 0.78] },
  boxBois: { f34: [-0.25, 0, 0.03], verre: [0.3, -0.25, -0.05, 0.03], demi2: [0.28, 0.45, 0.15, 0.07] },
  finale: { platE: [-1.35, 0], carton: [1.4, -0.75, 0.06], jetonEtoile: [0.5, 1.05], boxEcrits: [1.75, 0.9] },
  boxEcrits: { ecrits: [0, 0, -0.05] },
};
const caisse = (w: number, h: number, d: number, e: number, m: THREE.Material, r = 0.04) => groupe(bloc(w, e, d, m, 0, e / 2, 0, r), bloc(w, h, e, m, 0, h / 2, -d / 2 + e / 2, r), bloc(w, h, e, m, 0, h / 2, d / 2 - e / 2, r), bloc(e, h, d - e * 0.6, m, -w / 2 + e / 2, h / 2, 0, r), bloc(e, h, d - e * 0.6, m, w / 2 - e / 2, h / 2, 0, r));

export function creerBoite(id: BoxId): Boite {
  if (id === 'bocal') return creerBocal();
  const s = STYLES[id]!, { w, h, d } = s, e = s.ep ?? 0.1, hc = s.couv ?? h * 0.3, hb = h - hc, m = M[s.corps], q = M[s.metal ?? 'laiton'], v = M[s.garniture ?? 'velours'], genre = s.genre ?? 'coffret';
  const g = groupe(), corps = caisse(w, hb, d, e, m), dedans = groupe(), pivot = groupe(), couv = groupe(); g.add(corps, dedans, pivot); g.userData.tag = `box:${id}`; pivot.position.set(0, hb, -d / 2); pivot.add(couv); couv.position.z = d / 2; couv.userData.tag = `lid:${id}`;
  const fond = s.fond ?? e; dedans.position.y = fond + 0.012; g.add(mesh(new THREE.BoxGeometry(w - 2 * e, 0.02, d - 2 * e), v, 0, fond, 0, false));
  for (const [a, b, l, r] of [[0, -d / 2 + e + 0.006, w - 2 * e, 0], [0, d / 2 - e - 0.006, w - 2 * e, PI], [-w / 2 + e + 0.006, 0, d - 2 * e, PI / 2], [w / 2 - e - 0.006, 0, d - 2 * e, -PI / 2]]) { const p = mesh(new THREE.PlaneGeometry(l, hb - fond - 0.03), v, a, (hb + fond) / 2 - 0.01, b, false); p.rotation.y = r; g.add(p); }
  if (genre === 'livre') {
    // livre factice : plats de cuir débordants, tranche de papier
    corps.children.forEach((c, i) => { if (i) (c as THREE.Mesh).material = M.tranche; }); g.add(bloc(w + 0.1, 0.05, d + 0.08, m, 0, 0.0, 0.02, 0.02, 0.8)); couv.add(bloc(w + 0.1, 0.07, d + 0.1, m, 0, 0.03, 0.02, 0.025, 0.8)); const dosL = mesh(new THREE.CylinderGeometry(h / 2, h / 2, w + 0.1, 24, 1, false, 0, PI), m); dosL.rotation.set(0, 0, PI / 2); dosL.rotation.order = 'YXZ'; dosL.scale.z = 0.45; dosL.position.set(0, h / 2, -d / 2 + 0.01); dosL.rotation.y = PI; g.add(dosL);
    const o = mesh(new THREE.TorusGeometry(0.2, 0.012, 8, 40), M.laiton, 0, 0.066, 0); o.rotation.x = PI / 2; couv.add(o, cadreFilet(w - 0.12, d - 0.12, 0.068)); for (const a of [-1, 1]) for (const b of [-1, 1]) couv.add(bloc(0.2, 0.085, 0.2, M.laiton, a * (w / 2 - 0.04), 0.03, b * (d / 2 - 0.05) + 0.02, 0.02));
  } else {
    const dessus = groupe(); couv.add(dessus);
    if (genre === 'coffre') { // couvercle bombé
      const sh = new THREE.Shape(), n = 20; sh.moveTo(-d / 2, 0); for (let i = 0; i <= n; i++) { const a = PI - (i / n) * PI; sh.lineTo((Math.cos(a) * d) / 2, 0.35 + Math.sin(a) * (hc - 0.35)); } sh.lineTo(d / 2, 0); const tr = new THREE.Path(), f = 0.9; tr.moveTo((-d / 2) * f, 0.001); for (let i = 0; i <= n; i++) { const a = PI - (i / n) * PI; tr.lineTo(((Math.cos(a) * d) / 2) * f, 0.3 + Math.sin(a) * (hc - 0.52)); } tr.lineTo((d / 2) * f, 0.001); sh.holes.push(tr);
      const voute = (l: number, mat: THREE.Material, x: number, k = 1) => { const G = new THREE.ExtrudeGeometry(sh, { depth: l, bevelEnabled: false }); G.rotateY(-PI / 2); G.translate(l / 2, 0, 0); G.scale(1, k, k); const o = mesh(G, mat, x); const uv = G.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.22, uv.getY(i) * 0.22); return o; };
      const matBois = m; dessus.add(voute(w, matBois, 0)); for (const a of [-w / 2 + 0.1, w / 2 - 0.1]) { const p = new THREE.Shape(); p.moveTo(-d / 2, 0); for (let i = 0; i <= n; i++) { const t = PI - (i / n) * PI; p.lineTo((Math.cos(t) * d) / 2, 0.35 + Math.sin(t) * (hc - 0.35)); } p.lineTo(d / 2, 0); const G = new THREE.ExtrudeGeometry(p, { depth: 0.16, bevelEnabled: false }); G.rotateY(-PI / 2); G.translate(0.08, 0, 0); dessus.add(mesh(G, m, a)); }
      for (const a of [-w * 0.36, w * 0.36, -w / 2 + 0.24, w / 2 - 0.24]) dessus.add(voute(0.42, q, a, 1.018));
    } else { const c = caisse(w, hc, d, e, m); c.scale.y = -1; c.position.y = hc; c.traverse((o) => { if ((o as THREE.Mesh).isMesh) { const G = (o as THREE.Mesh).geometry; const ix = G.index; if (ix) { for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, a); } } else { for (const k of ['position', 'normal', 'uv']) { const A = G.attributes[k] as THREE.BufferAttribute, n = A.itemSize; for (let i = 0; i < A.count; i += 3) for (let j = 0; j < n; j++) { const a = A.array[i * n + j]; A.array[i * n + j] = A.array[(i + 2) * n + j]; A.array[(i + 2) * n + j] = a; } } } } }); aplatir(c); dessus.add(c); dessus.add(mesh(new THREE.BoxGeometry(w - 2 * e, 0.012, d - 2 * e), v, 0, hc - e - 0.01, 0, false)); if (genre === 'coffret') couv.add(cadreFilet(w - 0.24, d - 0.24, hc + 0.001)); }
    // ferrures : coins, bandes, charnières
    const k = genre === 'coffret' ? 0.17 : 0.4, ec = 0.02; for (const a of [-1, 1]) for (const b of [-1, 1]) { corps.add(bloc(k, k * 0.9, k, q, a * (w / 2 - k / 2 + ec), k * 0.45 - 0.01, b * (d / 2 - k / 2 + ec), 0.03)); if (genre !== 'coffre') couv.add(bloc(k, Math.min(hc, k) + ec, k, q, a * (w / 2 - k / 2 + ec), hc - Math.min(hc, k) / 2 + ec / 2, b * (d / 2 - k / 2 + ec), 0.03)); else corps.add(bloc(k, hb, k, q, a * (w / 2 - k / 2 + ec), hb / 2, b * (d / 2 - k / 2 + ec), 0.03)); }
    if (genre !== 'coffret') for (const a of [-w * 0.36, w * 0.36]) { corps.add(bloc(0.42, hb, 0.05, q, a, hb / 2, d / 2 + 0.01, 0.015)); if (genre === 'mallette') couv.add(bloc(0.42, hc, 0.05, q, a, hc / 2, d / 2 + 0.01, 0.015), bloc(0.42, 0.05, d, q, a, hc + 0.005, 0, 0.015)); for (const y of [0.18, hb - 0.18]) corps.add(clou(q, a - 0.12, y, d / 2 + 0.04), clou(q, a + 0.12, y, d / 2 + 0.04)); }
    if (genre === 'mallette') { const p = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.8, 0, 0], [-0.62, 0.02, 0.32], [0, 0.03, 0.42], [0.62, 0.02, 0.32], [0.8, 0, 0]].map((a) => new THREE.Vector3(...(a as [number, number, number])))), 30, 0.075, 10), M.cuirNoir); p.position.set(0, hc + 0.1, -0.2); couv.add(p, boule(0.1, q, -0.8, hc + 0.05, -0.2), boule(0.1, q, 0.8, hc + 0.05, -0.2)); }
    if (genre === 'coffret') corps.add(moulure(w + 0.08, 0.1, 0.08, m, 0, 0, d / 2 - 0.01));
    if (genre === 'coffre') for (const a of [-1, 1]) { const an = mesh(new THREE.TorusGeometry(0.45, 0.07, 10, 30, PI), q, a * (w / 2 + 0.06), hb * 0.62, 0); an.rotation.set(0, PI / 2, PI); corps.add(an); }
    for (const a of [-w * 0.3, w * 0.3]) { const c = tige(0.05, 0.4, q, a, hb, -d / 2 - 0.03); c.rotation.z = PI / 2; g.add(c); }
  }
  // serrures
  const ids = CONTENANTS[id].serrures, serr = ids.map((l, i) => {
    const o = creerSerrure(l), cle = CONTENANTS[id].serrures.length === 1 && o.molettes.length === 0 && !o.levier, k = s.echelleSerrure ?? (cle ? 1.1 : o.levier ? 1.08 : genre === 'coffret' ? Math.min(1, h / 0.82) : 1.5), x = ids.length > 1 ? (i - 0.5) * w * 0.47 : 0;
    o.g.scale.setScalar(k); o.g.position.set(x, cle ? hb * 0.62 : genre === 'livre' ? h * 0.42 : o.levier ? 0.68 : hb * 0.44, d / 2 + (cle ? 0.02 : 0.22 * k)); g.add(o.g); o.largeur *= k; if (!cle) { const y = o.g.position.y + (o.levier ? 0.8 : 0.42) * k; const mo = bloc(0.22 * k, 0.2 * k, 0.05, q, x, Math.min(h - 0.05, y + 0.08 * k), d / 2 + 0.03, 0.015); (mo.position.y > hb ? couv : g).add(mo); if (mo.position.y > hb) mo.position.y -= hb; } return o;
  });
  return articuler(id, g, { w, h, d }, dedans, serr, (t) => { pivot.rotation.x = -t * (s.angle ?? (genre === 'coffre' ? 1.5 : 1.85)); }, couv);
}
function aplatir(c: THREE.Object3D) { c.updateMatrix(); c.children.forEach((o) => { o.updateMatrix(); const M4 = c.matrix.clone().multiply(o.matrix); (o as THREE.Mesh).geometry.applyMatrix4(M4); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); }); c.position.set(0, 0, 0); c.scale.set(1, 1, 1); }
const clou = (m: THREE.Material, x: number, y: number, z: number) => { const b = boule(0.05, m, x, y, z); b.scale.z = 0.5; return b; };
function cadreFilet(w: number, d: number, y: number) { const g = groupe(), e = 0.016; for (const [a, b, l, p] of [[0, -d / 2, w, e], [0, d / 2, w, e], [-w / 2, 0, e, d], [w / 2, 0, e, d]]) g.add(mesh(new THREE.BoxGeometry(l, 0.008, p), M.laiton, a, y, b, false)); return g; }

export function articuler(id: BoxId, g: THREE.Group, t3: { w: number; h: number; d: number }, dedans: THREE.Group, serrures: Serrure[], poser: (t: number) => void, prise: THREE.Object3D): Boite {
  let t = 0, cible = 0, refus = 0; dedans.visible = false; poser(0); void prise; const retirer = () => { for (const s of serrures) if (s.molettes.length || s.levier) s.g.visible = t < 0.35; }; // cadenas décroché une fois le couvercle levé
  return { id, g, ...t3, dedans, serrures, get t() { return t; }, refus() { refus = 0.35; },
    regler(o, net) { cible = o ? 1 : 0; if (o) dedans.visible = true; if (net) { t = cible; poser(t); retirer(); dedans.visible = o; } },
    maj(dt) { let a = false; for (const s of serrures) a = s.maj(dt) || a; if (refus > 0) { refus = Math.max(0, refus - dt); poser(t + Math.abs(Math.sin(refus * 30)) * 0.02); a = true; } if (t !== cible) { const p = dt / 0.75; t = cible > t ? Math.min(cible, t + p) : Math.max(cible, t - p); poser(t * t * (3 - 2 * t)); retirer(); if (t === 0) dedans.visible = false; a = true; } return a; } };
}
function creerBocal(): Boite {
  const g = groupe(), dedans = groupe(), pivot = groupe(), r = 0.46, h = 1.25; g.userData.tag = 'box:bocal';
  const verre = new THREE.MeshPhysicalMaterial({ color: 0x6b3d12, roughness: 0.16, metalness: 0, transparent: true, opacity: 0.93, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.6 });
  const c = tour([[0, 0.0], [r * 0.9, 0], [r, 0.06], [r, h * 0.74], [r * 0.9, h * 0.84], [r * 0.82, h * 0.86], [r * 0.86, h * 0.92], [r * 0.76, h * 0.92], [r * 0.74, h * 0.84], [r * 0.9, h * 0.72], [r * 0.92, 0.1], [0, 0.08]], verre, 56); g.add(c, dedans, pivot); dedans.position.y = 0.1; const col = mesh(new THREE.TorusGeometry(r * 0.86, 0.03, 10, 48), M.laiton, 0, h * 0.85); col.rotation.x = PI / 2; g.add(col);
  pivot.position.set(0, h * 0.92, -r * 0.86); const lid = groupe(tour([[0, 0.0], [r * 0.9, 0], [r * 0.92, 0.07], [r * 0.6, 0.13], [0.08, 0.16], [0.07, 0.2], [0.11, 0.26], [0, 0.31]], M.laiton, 48)); lid.position.z = r * 0.86; lid.userData.tag = 'lid:bocal'; pivot.add(lid);
  const s = creerSerrure('l_bocal'); s.g.scale.setScalar(0.82); s.largeur *= 0.82; s.g.position.set(0, h * 0.42, r + 0.17); g.add(s.g, bloc(0.16, 0.3, 0.05, M.laiton, 0, h * 0.8, r * 0.95, 0.015));
  return articuler('bocal', g, { w: 1, h: h + 0.3, d: 1 }, dedans, [s], (t) => (pivot.rotation.x = -t * 1.9), lid);
}
export { contact };

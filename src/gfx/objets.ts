import * as THREE from 'three';
import { CARRE, CONTENANTS, CYLINDRE, LANGUETTES, OBJETS, PIECES, PLATEAUX, SACHET, SOLIDES, TROUS, TROUS_ROUGES, type BoxId, type ItemId, type PieceId, type PlateauId, type Teinte } from '../data';
import { TU } from './boites';
import * as Doc from './docs';
import { bloc, boule, groupe, mesh, M, tige, tour } from './mat';
import { alea, bois, texDe, toile } from './textures';
import { creerCle } from './serrures';
import { creerMaquette, creerPontAmovible } from './maquette';

const PI = Math.PI;
/* ── Feuillets ── */
export function petite(c: HTMLCanvasElement, w = 512) { const o = toile(w, Math.round((w * c.height) / c.width)), x = o.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); return o; }
export function feuillet(id: ItemId, larg?: number, net = false) {
  const d = Doc.DOCS[id]!, c = d.faces[0](), w = larg ?? d.echelle, h = (w * c.height) / c.width, g = new THREE.PlaneGeometry(w, h, 10, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w, b = p.getY(i) / h; p.setZ(i, 0.014 + (net ? 0 : 0.05 * Math.max(0, a * a * 3.2 - 0.32) * (b + 0.6) + 0.012 * Math.sin(b * 7 + a * 3) + 0.012)); }
  g.rotateX(-PI / 2); g.computeVertexNormals(); return mesh(g, new THREE.MeshStandardMaterial({ map: texDe(net ? c : petite(c)), roughness: 0.93, side: THREE.DoubleSide }));
}
/* ── Carré percé ── */
export const PAS = 0.42, RP = 0.155;
export const posTrou = (r: number, c: number) => new THREE.Vector3((c - 2.5) * PAS, 0.17, (r - 2.5) * PAS);
export const TEINTES: Record<Teinte, { css: string; motif: number }> = { A: { css: '#8e1f2f', motif: 0 }, B: { css: '#2c5aa8', motif: 1 }, C: { css: '#37803f', motif: 2 }, D: { css: '#d49a2a', motif: 3 } };
export const hauteurPlot = (h: number) => 0.1 + h * 0.165;
const _plots = new Map<number, THREE.Group>(), _bandes = new Map<number, THREE.Group>();
/** Exemplaires de manipulation, fabriqués une seule fois. */
export const plotMobile = (n: number) => _plots.get(n) ?? (_plots.set(n, creerPlot(n)), _plots.get(n)!);
export const bandeMobile = (k: number) => { let b = _bandes.get(k); if (!b) { b = creerLanguette(k, LS.w); b.userData.tag = `bande:s${k + 1}`; _bandes.set(k, b); } return b; };
export function creerPlot(n: number) {
  const p = CARRE.flat().find((q) => q.n === n)!, t = TEINTES[p.teinte], h = hauteurPlot(p.haut), g = groupe(); g.userData.tag = `plot:${n}`;
  const dess = (cote: boolean) => { const c = toile(cote ? 512 : 256, 256), x = c.getContext('2d')!; x.fillStyle = t.css; x.fillRect(0, 0, c.width, 256); const r = alea(n + 3); x.globalAlpha = 0.12; x.fillStyle = '#000'; for (let i = 0; i < 60; i++) x.fillRect(0, r() * 256, c.width, 1 + r() * 2); x.globalAlpha = 1; x.strokeStyle = x.fillStyle = 'rgba(255,240,205,.62)'; x.lineWidth = 7; return [c, x] as const; };
  const [a, x] = dess(true); if (t.motif === 1) for (const y of [90, 166]) { x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke(); } if (t.motif === 2) for (let i = -8; i < 16; i++) { x.beginPath(); x.moveTo(i * 42, 256); x.lineTo(i * 42 + 128, 0); x.stroke(); } if (t.motif === 3) for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 42.7 + (j % 2) * 21, 32 + j * 64, 8, 0, 7); x.fill(); }
  const [b, y] = dess(false); y.lineWidth = 5; y.beginPath(); y.arc(128, 128, 108, 0, 7); y.stroke(); y.fillStyle = '#fdf1d4'; y.font = `700 148px ${Doc.F.livre}, serif`; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText(String(n), 128, 138); if (n === 6 || n === 9) y.fillRect(98, 194, 60, 7);
  const ms = (c: HTMLCanvasElement) => new THREE.MeshStandardMaterial({ map: texDe(c), roughness: 0.45 }), cor = mesh(new THREE.CylinderGeometry(RP - 0.012, RP, h, 40), ms(a), 0, h / 2), dessus = mesh(new THREE.CylinderGeometry(RP - 0.03, RP - 0.012, 0.018, 40), new THREE.MeshStandardMaterial({ color: t.css, roughness: 0.45 }), 0, h + 0.009), f = new THREE.Mesh(new THREE.CircleGeometry(RP - 0.03, 40), ms(b)); f.rotation.x = -PI / 2; f.position.y = h + 0.0195; f.receiveShadow = true; g.add(cor, dessus, f); return g;
}
export function creerCarre() {
  const g = groupe(), L = 2.0, c = toile(1024, 1024), x = c.getContext('2d')!, k = 1024 / L, o = 512; g.userData.tag = 'item:carre'; g.add(bloc(L, 0.17, L, M.noyer, 0, 0.085, 0, 0.03));
  x.font = `600 40px ${Doc.F.livre}, serif`; x.fillStyle = '#eccf93'; x.textAlign = 'center'; const T = 'Chaque teinte et chaque taille, une fois par rangée, par colonne et par diagonale'; x.font = `600 27px ${Doc.F.livre}, serif`; x.fillText(T, 512, 990); x.strokeStyle = '#d9b46a'; x.lineWidth = 4; x.strokeRect(66, 66, 892, 892); Doc.rose(x, 34, 34, 24, '#e8c479');
  for (let r = 1; r <= 4; r++) for (let j = 1; j <= 4; j++) { const p = posTrou(r, j), a = o + p.x * k, b = o + p.z * k, vide = TROUS.some((t) => t[0] === r && t[1] === j), rouge = TROUS_ROUGES.some((t) => t[0] === r && t[1] === j); x.strokeStyle = rouge ? '#c3281b' : '#b8935a'; x.lineWidth = rouge ? 13 : 5; x.beginPath(); x.arc(a, b, RP * k + (rouge ? 13 : 9), 0, 7); x.stroke(); if (vide) { const gr = x.createRadialGradient(a, b - 12, 20, a, b, RP * k); gr.addColorStop(0, '#241208'); gr.addColorStop(1, '#0c0603'); x.fillStyle = gr; x.beginPath(); x.arc(a, b, RP * k, 0, 7); x.fill(); if (rouge) { x.fillStyle = '#d6402f'; x.font = `600 88px ${Doc.F.livre}, serif`; x.fillText('?', a, b + 28); } } }
  const f = new THREE.Mesh(new THREE.PlaneGeometry(L, L), new THREE.MeshStandardMaterial({ map: texDe(c), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })); f.rotation.x = -PI / 2; f.position.y = 0.1712; f.receiveShadow = true; g.add(f);
  CARRE.forEach((l, r) => l.forEach((p, j) => { if (TROUS.some((t) => t[0] === r + 1 && t[1] === j + 1)) return; const q = creerPlot(p.n); q.userData.tag = 'fixe'; q.position.copy(posTrou(r + 1, j + 1)); g.add(q); })); return g;
}
/* ── Solides ── */
export function creerSolide(id: 'tetra' | 'cube' | 'octa') {
  const g = groupe(), k = 0.62, S: THREE.Vector3[] = (id === 'tetra' ? [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map((v) => v.map((q) => q * 0.36)) : id === 'cube' ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1].map((q) => q * 0.36)) : [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((v) => v.map((q) => q * k))).map((v) => new THREE.Vector3(...(v as [number, number, number])));
  const F = id === 'tetra' ? [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]] : id === 'cube' ? [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]] : [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
  const j = { tetra: bois(parseInt(SOLIDES.tetra.teinte.slice(1), 16), 0xb08a52, 0.5, 256), cube: bois(parseInt(SOLIDES.cube.teinte.slice(1), 16), 0x4b2612, 0.5, 256), octa: bois(parseInt(SOLIDES.octa.teinte.slice(1), 16), 0x5a1810, 0.5, 256) }[id], mm = () => new THREE.MeshStandardMaterial({ ...j, roughness: 1 });
  F.forEach((f, i) => { const P = f.map((n) => S[n]), c = P.reduce((a, b) => a.clone().add(b), new THREE.Vector3()).divideScalar(P.length), n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])); if (n.dot(c) < 0) { P.reverse(); } const pos: number[] = [], uv: number[] = []; for (let t = 1; t < P.length - 1; t++) for (const q of [P[0], P[t], P[t + 1]]) { pos.push(q.x, q.y, q.z); uv.push(q.x + q.z * 0.4, q.y + q.z * 0.6); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.computeVertexNormals(); const m = mesh(G, mm()); m.userData.tag = `part:f${i}`; g.add(m); });
  const ar = new Set<string>(); F.forEach((f) => f.forEach((a, i) => { const b = f[(i + 1) % f.length]; ar.add([Math.min(a, b), Math.max(a, b)].join()); }));
  const up = new THREE.Vector3(0, 1, 0), lm = () => new THREE.MeshStandardMaterial({ color: 0xb58a44, metalness: 0.85, roughness: 0.36 }); [...ar].forEach((e, i) => { const [a, b] = e.split(',').map((n) => S[+n]), d = b.clone().sub(a), t = mesh(new THREE.CylinderGeometry(0.024, 0.024, d.length(), 12), lm()); t.position.copy(a).add(b).multiplyScalar(0.5); t.quaternion.setFromUnitVectors(up, d.normalize()); t.userData.tag = `part:a${i}`; g.add(t); });
  S.forEach((s, i) => { const b = mesh(new THREE.SphereGeometry(0.056, 20, 14), lm(), s.x, s.y, s.z); b.userData.tag = `part:s${i}`; g.add(b); }); return g;
}
/* ── Pièces de bois ── */
const _p: Partial<Record<PieceId, THREE.Group>> = {};
export const EP_PIECE = 0.11;
/** Pièce centrée sur son rectangle englobant ; la texture gravée est unique et définitive. */
export function creerPiece(id: PieceId) {
  if (_p[id]) return _p[id]!;
  const d = PIECES[id], s = new THREE.Shape(), pt = (p: readonly number[]) => [(p[0] - d.w / 2) * TU, -(p[1] - d.h / 2) * TU] as const, cx = d.poly.reduce((a, p) => a + p[0], 0) / d.poly.length, cy = d.poly.reduce((a, p) => a + p[1], 0) / d.poly.length;
  d.poly.forEach((p, i) => { const r = 0.012, q = [p[0] + Math.sign(cx - p[0]) * r, p[1] + Math.sign(cy - p[1]) * r], [a, b] = pt(q); i ? s.lineTo(a, b) : s.moveTo(a, b); });
  const G = new THREE.ExtrudeGeometry(s, { depth: EP_PIECE - 0.012, bevelSize: 0.005, bevelThickness: 0.006, bevelSegments: 2 }); G.rotateX(-PI / 2); const p = G.attributes.position, uv = G.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.42 + id.charCodeAt(0) * 0.13, p.getZ(i) * 0.42 + p.getY(i) * 0.4);
  const g = groupe(mesh(G, M.buis.clone())); const h = new THREE.ShapeGeometry(s), q = h.attributes.position, u2 = h.attributes.uv; for (let i = 0; i < q.count; i++) u2.setXY(i, q.getX(i) / (d.w * TU) + 0.5, q.getY(i) / (d.h * TU) + 0.5); h.rotateX(-PI / 2);
  const t = new THREE.Mesh(h, new THREE.MeshStandardMaterial({ map: texDe(Doc.marquesPiece(id)), transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -1 })); t.position.y = EP_PIECE + 0.0015; t.receiveShadow = true; g.add(t); g.userData.tag = `piece:${id}`; return (_p[id] = g);
}
export const BORD = 0.42, YP = 0.07;
let _cb: THREE.MeshStandardMaterial | null = null; const cadreBois = () => { if (!_cb) { _cb = M.buis.clone(); _cb.color.set(0xc9a980); } return _cb; };
export function creerPlateau(id: PlateauId) {
  const { w, h, rects } = PLATEAUX[id], g = groupe(), W = (w + 2 * BORD) * TU, H = (h + 2 * BORD) * TU, s = new THREE.Shape(), X = (v: number) => (v - w / 2) * TU, Y = (v: number) => -(v - h / 2) * TU; g.userData.tag = `item:${id}`;
  s.moveTo(-W / 2, -H / 2); s.lineTo(W / 2, -H / 2); s.lineTo(W / 2, H / 2); s.lineTo(-W / 2, H / 2); s.closePath();
  const trous: number[][][] = id === 'platE' ? [[[0, 0], [6, 0], [6, 2], [2, 2], [2, 3], [4, 3], [4, 5], [2, 5], [2, 6], [6, 6], [6, 8], [0, 8]]] : rects.map(([a, b, l, k]) => [[a, b], [a + l, b], [a + l, b + k], [a, b + k]]);
  for (const t of trous) { const p = new THREE.Path(); t.forEach(([a, b], i) => (i ? p.lineTo(X(a), Y(b)) : p.moveTo(X(a), Y(b)))); p.closePath(); s.holes.push(p); }
  const G = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelSize: -0.004, bevelThickness: 0.008, bevelSegments: 2 }); G.rotateX(-PI / 2); const p = G.attributes.position, uv = G.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.3, p.getZ(i) * 0.3 + p.getY(i) * 0.3); g.add(mesh(G, cadreBois())); g.add(bloc(W - 0.02, YP, H - 0.02, M.ebene, 0, YP / 2, 0, 0.01));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: texDe(Doc.fondPlateau(id, BORD)), transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 })); f.rotation.x = -PI / 2; f.position.y = 0.1295; f.raycast = () => {}; g.add(f); return g;
}
/* ── Languettes ── */
export const LS = { w: 2.5, h: (2.5 * Doc.P5.slot.h) / Doc.P5.slot.w };
export function creerLanguette(k: number, w = LS.w) {
  const t = texDe(Doc.languette(k)), m = mesh(new THREE.BoxGeometry(w, 0.02, (w * LS.h) / LS.w), [M.tranche, M.tranche, new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, alphaTest: 0.5 }), M.tranche, M.tranche, M.tranche], 0, 0.012); const g = groupe(m); g.userData.tag = `item:s${k + 1}`; return g;
}
/* ── Jetons, cylindre, sachet, verre ── */
export function creerJeton(s: string) {
  const g = groupe(), c = toile(256, 256), x = c.getContext('2d')!; x.fillStyle = '#d2a868'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#3a200e'; x.lineWidth = 6; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.stroke(); Doc.symbole(x, s, 128, 128, 150, '#2a1408'); const f = new THREE.Mesh(new THREE.CircleGeometry(0.31, 48), new THREE.MeshStandardMaterial({ map: texDe(c), roughness: 0.6 })); f.rotation.x = -PI / 2; f.position.y = 0.1005; g.add(tour([[0, 0], [0.33, 0], [0.35, 0.02], [0.35, 0.08], [0.31, 0.1], [0, 0.1]], M.buis, 48), f); return g;
}
export const CYL = { l: 2.3, r: 0.36 };
/** Cylindre couché : tambour gravé tournant dans une gaine de cuir percée de deux fenêtres. */
export function creerCylindre() {
  const g = groupe(), { l, r } = CYL, corps = groupe(); g.add(corps); corps.position.y = r + 0.1; const tamb = groupe(), t = texDe(Doc.bandeCylindre()); t.wrapS = THREE.RepeatWrapping; const c = mesh(new THREE.CylinderGeometry(r - 0.035, r - 0.035, l - 0.2, 72, 1, true), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); c.rotation.z = PI / 2; tamb.add(c); corps.add(tamb);
  const cuir = M.cuirBrun.clone(); cuir.side = THREE.DoubleSide; const demi = 0.36, morceau = (x0: number, x1: number, fen: boolean) => { const G = new THREE.CylinderGeometry(r, r, x1 - x0, fen ? 48 : 64, 1, true, fen ? demi : 0, fen ? 2 * PI - 2 * demi : 2 * PI); const m = mesh(G, cuir, (x0 + x1) / 2); m.rotation.z = PI / 2; corps.add(m); };
  const b = [-l / 2 + 0.06, -0.86, -0.38, -0.13, 0.86, l / 2 - 0.06]; morceau(b[0], b[1], false); morceau(b[1], b[2], true); morceau(b[2], b[3], false); morceau(b[3], b[4], true); morceau(b[4], b[5], false);
  for (const [a, d] of [[b[1], b[2]], [b[3], b[4]]]) { const h = 2 * r * Math.sin(demi), z = r * Math.cos(demi) + 0.004; for (const s of [-1, 1]) corps.add(bloc(d - a + 0.06, 0.03, 0.03, M.laiton, (a + d) / 2, (s * h) / 2, z, 0.01)); for (const q of [a, d]) { const k = mesh(new THREE.TorusGeometry(r + 0.003, 0.016, 8, 24, 2 * demi), M.laiton, q, 0, 0); k.rotation.set(0, PI / 2, 0); k.rotation.order = 'YXZ'; k.rotation.set(0, -PI / 2, -demi); k.scale.x = 1; corps.add(k); } }
  for (const s of [-1, 1]) { const o = groupe(tour([[0, 0], [r + 0.05, 0], [r + 0.06, 0.05], [r + 0.02, 0.1], [r * 0.7, 0.12], [r * 0.3, 0.17], [0.05, 0.2], [0, 0.2]], M.laiton, 56)); o.rotation.z = (-s * PI) / 2; o.position.x = s * (l / 2 - 0.08); corps.add(o); }
  for (const s of [-1, 1]) g.add(bloc(0.12, 0.24, 0.62, M.noyer, s * 0.98, 0.1, 0, 0.03)); g.userData.tambour = tamb; g.userData.tag = 'item:cylindre'; return g;
}
/** Angle du tambour présentant l'entrée k face au lecteur (légèrement vers le haut). */
export const angleCylindre = (k: number, incl = 0.0) => (k * 2 * PI) / CYLINDRE.length - incl;
export function creerSachet() {
  const p: [number, number][] = [[0, 0], [0.34, 0.01], [0.42, 0.12], [0.42, 0.3], [0.3, 0.5], [0.13, 0.62], [0.12, 0.68], [0.22, 0.8], [0.27, 0.86], [0.2, 0.84], [0, 0.72]], c = tour(p, M.lin, 48), a = c.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), t = Math.atan2(z, x), k = 1 + 0.07 * Math.sin(t * 9) * Math.min(1, y * 1.6) + 0.05 * Math.sin(t * 3 + y * 7); a.setXYZ(i, x * k, y, z * k); } c.geometry.computeVertexNormals(); const n = mesh(new THREE.TorusGeometry(0.135, 0.022, 8, 28), M.cuirRouge, 0, 0.64); n.rotation.x = PI / 2; return groupe(c, n);
}
export function creerVerre() {
  const g = groupe(), t = Doc.plaqueVerre(), w = 1.05, c = toile(700, 700), x = c.getContext('2d')!, L = Doc.LIVRE; const X0 = L.x + 7.6 * L.cell, W = 24 * L.cell, Y0 = L.y - 2 * L.cell; x.drawImage(t, X0, Y0, W, W, 0, 0, 700, 700); const f = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshStandardMaterial({ map: texDe(c), transparent: true, roughness: 0.12, side: THREE.DoubleSide })); f.rotation.x = -PI / 2; f.position.y = 0.03; g.add(f); return g;
}
export function creerDemi(k: 1 | 2, larg = 1.6) {
  const c = petite(Doc.demiParchemin(k), 1200), h = (larg * Doc.PARCH.h) / Doc.PARCH.w, m = mesh(new THREE.PlaneGeometry(larg, h), new THREE.MeshStandardMaterial({ map: texDe(c), transparent: true, alphaTest: 0.35, roughness: 0.95, side: THREE.DoubleSide })); m.rotation.x = -PI / 2; m.position.y = 0.014; return groupe(m);
}
export { creerPontAmovible };

const cacheObj: Partial<Record<ItemId, THREE.Object3D>> = {};
/** Modèle unique de chaque objet transportable (hors boîtes, gérées à part). */
export function objet(id: ItemId): THREE.Object3D {
  if (cacheObj[id]) return cacheObj[id]!;
  let o: THREE.Object3D;
  if (id in PIECES) o = creerPiece(id as PieceId);
  else if (/^s\d$/.test(id)) o = creerLanguette(+id[1] - 1, 1.75);
  else if (id in PLATEAUX) o = creerPlateau(id as PlateauId);
  else if (Doc.DOCS[id]) o = groupe(feuillet(id));
  else switch (id) {
    case 'carre': o = creerCarre(); break; case 'sachet': o = creerSachet(); break; case 'tetra': case 'cube': case 'octa': { const s = creerSolide(id); s.position.y = 0.42; o = groupe(s); break; }
    case 'cle1': case 'cle2': { const k = creerCle(id); k.rotation.x = PI / 2; k.position.y = 0.05; o = groupe(k); break; } case 'jetonPi': o = creerJeton('π'); break; case 'jetonPhi': o = creerJeton('φ'); break; case 'jetonEtoile': o = creerJeton('etoile8'); break;
    case 'cylindre': o = creerCylindre(); break; case 'maquette': o = creerMaquette().g; break; case 'pontAmovible': o = creerPontAmovible(); break; case 'verre': o = creerVerre(); break; case 'demi1': o = creerDemi(1, 1.15); break; case 'demi2': o = creerDemi(2, 1.15); break; default: o = groupe();
  }
  o.userData.tag ??= `item:${id}`; if (OBJETS[id]) o.name = id; return (cacheObj[id] = o);
}
export const estBoite = (id: string): id is BoxId => id in CONTENANTS;
export { SACHET, LANGUETTES, tige };

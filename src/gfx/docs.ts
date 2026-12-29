import { ANAMORPHOSE, CASE_ROUGE, CERCLES, CERCLE_SEUL, JAUNE, MELANGES, CYLINDRE, ENEIDE, FLECHES, HORLOGE, JOURNAL, LANGUETTES, MARQUES, PARCHEMIN, PIECES, PIGMENTS, PLAQUE, PLATEAUX, POLYGONES, POSES, type Hachure, type ItemId, type PieceId, type Pigment, type PlateauId } from '../data';
import { cercles, glyphes, GRILLE, pascal } from '../logic/eneide';
import { deformer } from '../logic/anamorphose';
import { plateauVersLocal } from '../logic/tangram';
import { alea, fbm, toile } from './textures';

/* Documents dessinés en 2D haute définition. La même toile sert au feuillet 3D et à la lecture. */
export const ENCRE = '#2b1a10', SEPIA = '#6b4526', SANGUINE = '#96301f';
export const F = { livre: '"EB Garamond"', titre: '"IM Fell English"', sc: '"IM Fell English SC"', main: '"La Belle Aurore"' };
type X = CanvasRenderingContext2D;
export const LARG = 1400, HAUT = 1980;

export function papier(w: number, h: number, graine = 1, ton: [number, number, number] = [233, 218, 183], use = 1): [HTMLCanvasElement, X] {
  const c = toile(w, h), x = c.getContext('2d')!, s = 4, W = Math.ceil(w / s), H = Math.ceil(h / s), im = new ImageData(W, H), r = alea(graine * 7919 + 3);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = fbm(i / 90 + graine * 7, j / 90, 4, 256, 256), b = Math.min(i, j, W - 1 - i, H - 1 - j) / (W * 0.13), bord = Math.max(0, 1 - b) ** 2 * (0.5 + a), g = (r() - 0.5) * 7, t = (a - 0.5) * 38 * use - bord * 56 * use + g;
    im.data.set([ton[0] + t, ton[1] + t * 1.14, ton[2] + t * 1.35, 255], (j * W + i) * 4);
  }
  const p = toile(W, H); p.getContext('2d')!.putImageData(im, 0, 0);
  x.imageSmoothingQuality = 'high'; x.drawImage(p, 0, 0, w, h);
  x.globalAlpha = 0.05; x.strokeStyle = '#5a3b1c'; x.lineWidth = 1;
  for (let i = 0; i < w / 9; i++) { x.beginPath(); x.moveTo(i * 9, 0); x.lineTo(i * 9, h); x.stroke(); }
  for (let i = 0; i < 90; i++) { const a = r() * w, b = r() * h; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 20 * r(), b + 14 * r(), a + 34 * (r() - 0.5), b + 34 * (r() - 0.5)); x.stroke(); }
  x.globalAlpha = 1;
  return [c, x];
}
export function para(x: X, t: string, px: number, py: number, larg: number, inter: number, retrait = 0): number {
  for (const bl of t.split('\n')) {
    let l = '', d = retrait;
    for (const m of bl.split(' ')) {
      const e = l ? l + ' ' + m : m;
      if (x.measureText(e).width > larg - d && l) { x.fillText(l, px + d, py); py += inter; l = m; d = 0; } else l = e;
    }
    x.fillText(l, px + d, py); py += inter;
  }
  return py;
}
const police = (x: X, taille: number, fam: string, style = '') => (x.font = `${style} ${taille}px ${fam}, "EB Garamond", serif`);
const centre = (x: X, t: string, cx: number, y: number) => { x.textAlign = 'center'; x.fillText(t, cx, y); x.textAlign = 'left'; };
function numero(x: X, n: number, w = LARG, h = HAUT) { x.fillStyle = ENCRE; police(x, 78, F.livre, '500'); centre(x, String(n), w / 2, h - 78); filet(x, w / 2 - 150, h - 102, 90); filet(x, w / 2 + 60, h - 102, 90); }
function filet(x: X, a: number, b: number, l: number, c = SEPIA) { x.strokeStyle = c; x.lineWidth = 3; x.beginPath(); x.moveTo(a, b); x.lineTo(a + l, b); x.stroke(); x.fillStyle = c; x.beginPath(); x.arc(a + l / 2, b, 6, 0, 7); x.fill(); x.fillStyle = ENCRE; }
/** Emblème commun à la page 5 et aux languettes : compas ouvert dans un cercle. */
export function embleme(x: X, cx: number, cy: number, r: number, c = SEPIA) {
  x.save(); x.translate(cx, cy); x.scale(r / 100, r / 100); x.strokeStyle = x.fillStyle = c; x.lineWidth = 7; x.lineCap = 'round';
  x.beginPath(); x.arc(0, 0, 92, 0, 7); x.stroke(); x.beginPath(); x.moveTo(0, -56); x.lineTo(-44, 56); x.moveTo(0, -56); x.lineTo(44, 56); x.moveTo(-30, 14); x.quadraticCurveTo(0, 34, 30, 14); x.stroke(); x.beginPath(); x.arc(0, -60, 13, 0, 7); x.fill(); x.restore();
}
export function polyg(x: X, cx: number, cy: number, r: number, n: number, rot = -Math.PI / 2) { x.beginPath(); for (let i = 0; i < n; i++) { const a = rot + (i * 2 * Math.PI) / n + (n % 2 ? 0 : Math.PI / n); x[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); }
export function pigment(x: X, css: string, h: Hachure, a: number, b: number, w: number, k: number, pas = 13) {
  x.save(); x.beginPath(); x.rect(a, b, w, k); x.clip(); x.fillStyle = css; x.fillRect(a, b, w, k); hachures(x, h, a, b, w, k, pas); x.restore();
}
function hachures(x: X, h: Hachure, a: number, b: number, w: number, k: number, pas: number) {
  x.strokeStyle = x.fillStyle = 'rgba(20,10,5,.33)'; x.lineWidth = Math.max(1.4, pas / 7); const m = w + k;
  if (h === 'points') { for (let i = pas / 2; i < w; i += pas) for (let j = pas / 2; j < k; j += pas) { x.beginPath(); x.arc(a + i, b + j, pas / 7, 0, 7); x.fill(); } return; }
  if (h === 'nu') return;
  if (h === 'croix') { hachures(x, 'vertical', a, b, w, k, pas); hachures(x, 'contre', a, b, w, k, pas); return; }
  for (let i = -m; i < m; i += pas) { x.beginPath(); if (h === 'horizontal') { x.moveTo(a, b + i); x.lineTo(a + w, b + i); } else if (h === 'vertical') { x.moveTo(a + i, b); x.lineTo(a + i, b + k); } else if (h === 'diagonale') { x.moveTo(a + i, b); x.lineTo(a + i + k, b + k); } else { x.moveTo(a + i + k, b); x.lineTo(a + i, b + k); } x.stroke(); }
}

/* ── Planche murale des polygones ── */
export function planchePolygones(): HTMLCanvasElement {
  const W = 1500, H = 1760, [c, x] = papier(W, H, 5, [226, 210, 172]);
  x.strokeStyle = SEPIA; x.lineWidth = 6; x.strokeRect(44, 44, W - 88, H - 88); x.lineWidth = 2; x.strokeRect(60, 60, W - 120, H - 120);
  x.fillStyle = ENCRE; police(x, 88, F.titre); x.fillText('Des figures régulières', 120, 200); police(x, 44, F.titre, 'italic'); x.fillText('tracées au compas et à la règle', 124, 268);
  horloge(x, W - 250, 225, 128);
  const g = 420, ox = 330, oy = 590, pos = (n: number) => { const p = POLYGONES.find((q) => q.cotes === n)!; return [ox + p.x * g, oy + p.y * g]; };
  for (const [a, b] of FLECHES) {
    const [ax, ay] = pos(a), [bx, by] = pos(b), ux = (bx - ax) / g, uy = (by - ay) / g, s = 146, e = 150;
    const x0 = ax + ux * s, y0 = ay + uy * s, x1 = bx - ux * e, y1 = by - uy * e;
    x.strokeStyle = x.fillStyle = SANGUINE; x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1 - ux * 26, y1 - uy * 26); x.stroke();
    x.beginPath(); x.moveTo(x1 + ux * 6, y1 + uy * 6); x.lineTo(x1 - ux * 38 - uy * 25, y1 - uy * 38 - ux * 25); x.lineTo(x1 - ux * 26, y1 - uy * 26); x.lineTo(x1 - ux * 38 + uy * 25, y1 - uy * 38 + ux * 25); x.fill();
  }
  for (const p of POLYGONES) {
    const [cx, cy] = pos(p.cotes);
    x.strokeStyle = 'rgba(107,69,38,.5)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, 118, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx - 9, cy); x.lineTo(cx + 9, cy); x.moveTo(cx, cy - 9); x.lineTo(cx, cy + 9); x.stroke();
    polyg(x, cx, cy, 118, p.cotes); x.fillStyle = 'rgba(178,140,80,.33)'; x.fill(); x.strokeStyle = ENCRE; x.lineWidth = 7; x.lineJoin = 'round'; x.stroke();
    x.fillStyle = ENCRE; for (let i = 0; i < p.cotes; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / p.cotes + (p.cotes % 2 ? 0 : Math.PI / p.cotes); x.beginPath(); x.arc(cx + 118 * Math.cos(a), cy + 118 * Math.sin(a), 8, 0, 7); x.fill(); }
  }
  return c;
}
function horloge(x: X, cx: number, cy: number, r: number) {
  x.save(); x.translate(cx, cy); x.fillStyle = '#f4ead0'; x.strokeStyle = ENCRE; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r * 0.88, 0, 7); x.stroke();
  x.fillStyle = ENCRE; police(x, r * 0.25, F.livre, '600'); x.textAlign = 'center'; x.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = (i * Math.PI) / 6 - Math.PI / 2; x.fillText(t, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7 + 2); });
  for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30; x.lineWidth = i % 5 ? 1.5 : 5; x.beginPath(); x.moveTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88); x.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); x.stroke(); }
  const aig = (a: number, l: number, e: number) => { x.save(); x.rotate(a); x.beginPath(); x.moveTo(-e, 12); x.lineTo(-e * 0.8, -l * 0.7); x.lineTo(0, -l); x.lineTo(e * 0.8, -l * 0.7); x.lineTo(e, 12); x.closePath(); x.fill(); x.restore(); };
  aig(((HORLOGE.h % 12) + HORLOGE.m / 60) * (Math.PI / 6), r * 0.45, 8); aig((HORLOGE.m * Math.PI) / 30, r * 0.8, 5); x.beginPath(); x.arc(0, 0, 10, 0, 7); x.fill(); x.restore();
}

/* ── Feuillets ── */
function lettre() {
  const [c, x] = papier(LARG, HAUT, 11); x.fillStyle = ENCRE; police(x, 74, F.main); let y = para(x, 'À toi qui portes encore notre nom,', 150, 330, 1120, 92);
  y = para(x, 'Personne ici ne doute de ton esprit. Mais avant de te confier les derniers feuillets de Leonhard, j’aimerais que tu voies son atelier comme il le voyait. Commence par son carnet. Il avait une façon bien à lui de donner des directions.', 150, y + 50, 1110, 98, 70);
  y = para(x, 'Prends ton temps. Rien ne presse ici, et rien ne s’abîme à être regardé deux fois. Garde ce que tu trouves : chez lui, un objet servait rarement une seule fois.', 150, y + 40, 1110, 98, 70);
  para(x, 'Ta grand-tante Albertine', 700, y + 80, 620, 90); embleme(x, 260, HAUT - 240, 74); return c;
}
function page1() {
  const [c, x] = papier(LARG, HAUT, 12); x.fillStyle = ENCRE; police(x, 86, F.titre); centre(x, 'Des polygones réguliers', LARG / 2, 260); filet(x, LARG / 2 - 170, 310, 340);
  police(x, 66, F.main); let y = para(x, 'J’ai commencé avec trois côtés, faute de pouvoir faire moins. Ensuite, à chaque pas, un côté de plus. Un seul, jamais deux.', 170, 450, 1060, 92);
  y = para(x, 'Ma planche est au mur. Les flèches y sont plus bavardes que moi : toutes ne méritent pas d’être suivies. Je retiens seulement de quel côté je suis parti, à chaque fois.', 170, y + 40, 1060, 92);
  const r = [0, 1, 2]; r.forEach((i) => { const cx = 330 + i * 370, cy = 1400; x.strokeStyle = SEPIA; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, 130, 0, 7); x.stroke(); polyg(x, cx, cy, 130, 3 + i); x.strokeStyle = ENCRE; x.lineWidth = 6; x.stroke(); });
  x.fillStyle = SEPIA; police(x, 60, F.titre, 'italic'); centre(x, 'et ainsi de suite…', LARG / 2, 1690); numero(x, 1); return c;
}
function billet() {
  const [c, x] = papier(1400, 1000, 13); x.fillStyle = ENCRE; police(x, 78, F.main); const y = para(x, 'Ne classe pas mes feuillets par numéro. Souviens-toi de l’ordre dans lequel tu les as trouvés. Deux faces d’une même feuille arrivent ensemble.', 150, 280, 1100, 112);
  para(x, 'L. E.', 1060, y + 60, 300, 90); x.strokeStyle = 'rgba(80,50,20,.25)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 500); x.lineTo(1400, 500); x.stroke(); return c;
}
function solideFil(x: X, cx: number, cy: number, r: number, k: number) {
  const S = Math.SQRT1_2, pts = ([[[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map((p) => p.map((v) => v * 0.6)), [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? S : -S, i & 2 ? S : -S, i & 4 ? S : -S].map((v) => v * 0.82)), [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]] as number[][][])[k];
  const q = pts.map(([a, b, d]) => { const u = a * 0.85 + d * 0.53, v = d * 0.85 - a * 0.53; return [cx + u * r, cy - (b * 0.93 - v * 0.36) * r, v]; });
  const lim = [1.75, 1.2, 1.5][k]; x.lineWidth = 5; x.strokeStyle = ENCRE;
  q.forEach((a, i) => q.forEach((b, j) => { if (j > i && Math.hypot(...pts[i].map((v, m) => v - pts[j][m])) < lim) { x.setLineDash((a[2] + b[2]) / 2 < -0.25 ? [10, 12] : []); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); } })); x.setLineDash([]);
}
function page9() {
  const [c, x] = papier(LARG, HAUT, 14); x.fillStyle = ENCRE; police(x, 86, F.titre); centre(x, 'Des corps solides', LARG / 2, 250); filet(x, LARG / 2 - 170, 300, 340);
  police(x, 58, F.main); let y = para(x, 'Prends un solide et retourne-le. Compte ses sommets, ses arêtes et ses faces. Marque ce que tu as déjà compté, on s’y perd vite.', 160, 410, 1080, 76);
  y = para(x, 'Aux sommets j’ôte les arêtes, puis j’ajoute les faces. Je l’ai fait pour mes trois solides, et j’ai noté les trois résultats côte à côte.', 160, y + 20, 1080, 76);
  [0, 1, 2].forEach((i) => solideFil(x, 330 + i * 370, y + 150, 140, i)); // sous le texte, quelle que soit sa longueur
  const T = y + 430, L = [200, 480, 700, 900, 1200]; x.strokeStyle = SEPIA; x.lineWidth = 3; [0, 1, 2, 3].forEach((i) => { x.beginPath(); x.moveTo(200, T + i * 110); x.lineTo(1200, T + i * 110); x.stroke(); }); L.slice(1, 4).forEach((a) => { x.beginPath(); x.moveTo(a, T - 90); x.lineTo(a, T + 330); x.stroke(); });
  x.fillStyle = ENCRE; police(x, 60, F.livre, 'italic'); centre(x, 'sommets', 340, T - 24); centre(x, 'arêtes', 590, T - 24); centre(x, 'faces', 800, T - 24); centre(x, 'S − A + F', 1050, T - 24); numero(x, 9); return c;
}
function patrons() {
  const [c, x] = papier(1700, 1300, 15, [226, 214, 190]); x.lineJoin = 'round';
  const trace = (polys: number[][][], ox: number, oy: number, s: number, f: string) => { for (const p of polys) { x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](ox + a * s, oy + b * s)); x.closePath(); x.fillStyle = f; x.fill(); x.setLineDash([16, 10]); x.strokeStyle = SEPIA; x.lineWidth = 3; x.stroke(); } x.setLineDash([]); };
  const h = Math.sqrt(3) / 2, up = (a: number, b: number) => [[a, b + h], [a + 1, b + h], [a + 0.5, b]], dn = (a: number, b: number) => [[a, b], [a + 1, b], [a + 0.5, b + h]];
  trace([up(0.5, 0), up(0, h), dn(0.5, h), up(1, h)], 130, 200, 200, 'rgba(214,178,118,.55)');
  trace([[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]].map(([a, b]) => [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]]), 860, 150, 175, 'rgba(132,84,48,.45)');
  trace([up(0, h), dn(0.5, h), up(1, h), dn(1.5, h), up(2, h), dn(2.5, h), up(1, 0).map(([a, b]) => [a, b]), dn(1.5, 2 * h)], 420, 760, 200, 'rgba(150,54,36,.4)');
  x.fillStyle = ENCRE; police(x, 54, F.titre, 'italic'); x.fillText('Trois corps mis à plat', 110, 120); police(x, 46, F.main); para(x, 'Pliés, ils gardent le même nombre de faces. Certains bords n’en feront plus qu’un.', 110, 720, 560, 56); return c;
}
/** Image redressée : un arbre dont les branches portent la lecture. */
export function arbre(): HTMLCanvasElement {
  const W = 900, H = 1040, c = toile(W, H), x = c.getContext('2d', { willReadFrequently: true })!, r = alea(77); x.lineCap = x.lineJoin = 'round';
  const V = (p: number[][], e0: number, e1: number, col = '#3b2112') => { // branche effilée le long d'une courbe de Catmull-Rom
    const q: number[][] = []; for (let i = 0; i < p.length - 1; i++) for (let t = 0; t < 1; t += 0.04) { const a = p[Math.max(0, i - 1)], b = p[i], d = p[i + 1], f = p[Math.min(p.length - 1, i + 2)]; q.push([0, 1].map((k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - f[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + f[k]) * t * t * t))); }
    x.strokeStyle = col; q.forEach((a, i) => { if (!i) return; x.lineWidth = e0 + (e1 - e0) * (i / q.length); x.beginPath(); x.moveTo(q[i - 1][0], q[i - 1][1]); x.lineTo(a[0], a[1]); x.stroke(); }); return q; };
  const feuille = (a: number, b: number, t: number, s: number) => { x.save(); x.translate(a, b); x.rotate(t); x.fillStyle = ['#4d6b33', '#6d7f38', '#8a7a2e', '#3f5c33'][(r() * 4) | 0]; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * 0.5, -s * 0.42, s, 0); x.quadraticCurveTo(s * 0.5, s * 0.42, 0, 0); x.fill(); x.restore(); };
  V([[440, 1040], [452, 930], [440, 830], [450, 760]], 92, 56); V([[450, 800], [330, 742], [205, 742], [150, 690]], 44, 26); V([[450, 790], [452, 720], [448, 690]], 50, 30); V([[450, 810], [580, 750], [690, 742], [740, 690]], 44, 26);
  for (let i = 0; i < 9; i++) V([[440 + (r() - 0.5) * 60, 1036], [440 + (i - 4) * 60, 1010 + r() * 20]], 26, 8);
  // 3
  const d3 = [V([[62, 255], [110, 185], [195, 175], [250, 240], [222, 330], [150, 372]], 22, 30), V([[150, 372], [240, 392], [276, 480], [250, 600], [150, 690], [60, 620]], 30, 20)];
  const d2 = [V([[352, 280], [385, 195], [470, 175], [535, 240], [520, 350], [440, 500], [352, 676]], 20, 32), V([[352, 676], [448, 690], [556, 668]], 32, 20)];
  const d9 = [V([[826, 330], [790, 420], [700, 430], [640, 350], [650, 240], [730, 172], [810, 220], [832, 330]], 20, 28), V([[832, 330], [838, 460], [800, 610], [740, 690]], 28, 32)];
  for (const q of [...d3, ...d2, ...d9]) q.forEach((p, i) => { if (i % 7 === 3 && i + 1 < q.length) { const a = Math.atan2(q[i + 1][1] - p[1], q[i + 1][0] - p[0]); const s = r() < 0.5 ? 1 : -1; feuille(p[0], p[1], a + s * (0.9 + r() * 0.5), 34 + r() * 12); } });
  return c;
}
let _ana: HTMLCanvasElement | null = null;
export function anamorphose(): HTMLCanvasElement {
  if (_ana) return _ana;
  const W = 1800, H = Math.round((W * ANAMORPHOSE.feuille.h) / ANAMORPHOSE.feuille.w), [c, x] = papier(W, H, 16, [238, 226, 196]), s = arbre(), im = s.getContext('2d')!.getImageData(0, 0, s.width, s.height);
  // alpha prémultiplié pour éviter les franges
  const d = im.data; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; d[i] *= a; d[i + 1] *= a; d[i + 2] *= a; }
  const o = deformer(im, W, H), t = toile(W, H), n = new ImageData(W, H); for (let i = 0; i < o.data.length; i += 4) { const a = o.data[i + 3] / 255 || 1; n.data.set([o.data[i] / a, o.data[i + 1] / a, o.data[i + 2] / a, o.data[i + 3]], i); }
  t.getContext('2d')!.putImageData(n, 0, 0); x.drawImage(t, 0, 0);
  const k = W / ANAMORPHOSE.feuille.w; x.strokeStyle = 'rgba(107,69,38,.3)'; x.lineWidth = 2; x.setLineDash([4, 9]); x.beginPath(); x.arc(W / 2 + ANAMORPHOSE.cible.x * k, H / 2 + ANAMORPHOSE.cible.z * k, ANAMORPHOSE.cylindre.r * k * 1.0, 0, 7); x.stroke(); x.setLineDash([]);
  x.fillStyle = SEPIA; police(x, 50, F.main); x.fillText('Il pousse droit, pour qui sait où planter le pot.', 70, H - 50); return (_ana = c);
}
/* Page 5 : les emplacements sont décrits en fractions pour servir aussi à la pose des languettes. */
export const P5 = { slot: { x: 190, y: 985, w: 1020, h: 98, pas: 108 } };
function page5() {
  const [c, x] = papier(LARG, HAUT, 17); x.fillStyle = ENCRE; embleme(x, 170, 170, 70); police(x, 78, F.titre); x.fillText('De quelques pigments', 290, 165); police(x, 52, F.main); x.fillText('Où deux pigments se recouvrent, un autre naît.', 290, 235); x.fillText('Dans leurs noms, un signe se tient plus droit.', 290, 300);
  const r = 150, pas = 222, cy = 625, X = (i: number) => 245 + i * pas, enc = (p: Pigment | 'jaune') => (p === 'jaune' ? JAUNE : PIGMENTS[p]);
  const rond = (a: number, k: number) => { x.beginPath(); x.arc(a, cy, k, 0, 7); }, plein = (p: Pigment | 'jaune', a: number, k: number) => { const e = enc(p); pigment(x, e.css, e.hachure, a - k, cy - k, 2 * k, 2 * k); };
  const nom = (p: Pigment | 'jaune', a: number, b: number) => { x.fillStyle = ENCRE; police(x, 62, F.livre, '500'); centre(x, enc(p).texte, a, b); };
  CERCLES.forEach((p, i) => { x.save(); rond(X(i), r); x.clip(); plein(p, X(i), r); x.restore(); nom(p, X(i), cy + r + 70); });
  MELANGES.forEach((p, i) => { const m = (X(i) + X(i + 1)) / 2; x.save(); rond(X(i), r); x.clip(); rond(X(i + 1), r); x.clip(); plein(p, m, r); x.restore(); x.strokeStyle = ENCRE; x.lineWidth = 2.5; x.beginPath(); x.moveTo(m, cy - 70); x.lineTo(m, cy - r - 42); x.stroke(); x.fillStyle = ENCRE; x.beginPath(); x.arc(m, cy - 70, 6, 0, 7); x.fill(); nom(p, m, cy - r - 60); });
  x.strokeStyle = ENCRE; x.lineWidth = 5; CERCLES.forEach((_p, i) => { rond(X(i), r); x.stroke(); });
  { const a = 1212, k = 105; x.save(); rond(a, k); x.clip(); plein(CERCLE_SEUL, a, k); x.restore(); x.strokeStyle = ENCRE; x.lineWidth = 5; rond(a, k); x.stroke(); nom(CERCLE_SEUL, a, cy + r + 70); }
  const s = P5.slot; x.strokeStyle = SEPIA; x.lineWidth = 3; for (let i = 0; i < 7; i++) { x.strokeRect(s.x, s.y + i * s.pas, s.w, s.h); x.setLineDash([6, 8]); x.lineWidth = 1.5; for (let j = 0; j < 7; j++) { const a = s.x + s.w * (0.17 + (0.83 * j) / 7); x.beginPath(); x.moveTo(a, s.y + i * s.pas); x.lineTo(a, s.y + i * s.pas + s.h); x.stroke(); } x.setLineDash([]); x.lineWidth = 3; }
  const x0 = s.x + s.w * 0.17, x1 = s.x + s.w, y0 = s.y, y1 = s.y + 6 * s.pas + s.h, dx = (x1 - x0) * 0.055, dy = (y1 - y0) * 0.055; x.strokeStyle = x.fillStyle = SANGUINE; x.lineWidth = 5; x.beginPath(); x.moveTo(x0 - dx, y0 - dy); x.lineTo(x1 + dx, y1 + dy); x.stroke(); x.beginPath(); x.arc(x0 - dx, y0 - dy, 11, 0, 7); x.fill();
  const a = Math.atan2(dy, dx); x.save(); x.translate(x1 + dx, y1 + dy); x.rotate(a); x.beginPath(); x.moveTo(14, 0); x.lineTo(-24, -15); x.lineTo(-24, 15); x.fill(); x.restore();
  for (let i = 0; i < 7; i++) embleme(x, s.x - 62, s.y + i * s.pas + s.h / 2, 30, 'rgba(107,69,38,.6)');
  numero(x, 5); return c;
}
function page6() {
  const [c, x] = papier(LARG, HAUT, 18); x.fillStyle = ENCRE; police(x, 82, F.titre); centre(x, 'Des figures qu’on défait', LARG / 2, 260); filet(x, LARG / 2 - 170, 310, 340);
  police(x, 66, F.main); let y = para(x, 'Une planchette sciée garde la même surface, quel que soit le dessin qu’on en refait. Je n’en jette donc aucune. Celle qui fermait un carré ce matin fera ce soir une tout autre figure.', 170, 450, 1060, 92);
  y = para(x, 'Pour m’y retrouver, je regarde le filet peint le long des bords : quand il court sans se rompre, les morceaux sont à leur place.', 170, y + 40, 1060, 92);
  x.strokeStyle = ENCRE; x.lineWidth = 5; const o = 1330; x.strokeRect(250, o, 360, 360); x.beginPath(); x.moveTo(250, o + 250); x.lineTo(610, o + 110); x.stroke(); x.beginPath(); x.moveTo(790, o + 250); x.lineTo(1150, o + 110); x.lineTo(1150, o + 360); x.lineTo(790, o + 360); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(820, o + 210); x.lineTo(820, o - 40); x.lineTo(1180, o - 40); x.lineTo(1180, o + 70); x.closePath(); x.stroke(); numero(x, 6); return c;
}
function page7() {
  const [c, x] = papier(LARG, HAUT, 19); x.fillStyle = ENCRE; police(x, 74, F.titre); centre(x, 'Journal de Königsberg', LARG / 2, 185); filet(x, LARG / 2 - 170, 215, 340); let y = 285;
  for (const j of JOURNAL) { x.fillStyle = SANGUINE; police(x, 44, F.livre, '600 italic'); x.fillText(j.date, 120, y); x.fillStyle = ENCRE; police(x, 49, F.main); y = para(x, j.texte, 120, y + 52, 1180, 54) + 13; } numero(x, 7); return c;
}
function page3() {
  const [c, x] = papier(LARG, HAUT, 20); x.fillStyle = ENCRE; police(x, 80, F.titre); centre(x, 'Pour retrouver un nombre', LARG / 2, 240); filet(x, LARG / 2 - 170, 290, 340); police(x, 63, F.main);
  let y = para(x, 'J’écris d’abord la ligne, ensuite la valeur. Et comme une même valeur revient souvent, un petit chiffre au pied dit laquelle, en comptant de gauche à droite.', 160, 420, 1080, 88);
  const cy = 1010; x.fillStyle = SEPIA; police(x, 50, F.livre, 'italic'); x.fillText('ligne 2', 220, cy + 18); x.fillStyle = ENCRE; police(x, 100, F.livre); ['1', '2', '1'].forEach((t, i) => centre(x, t, 600 + i * 200, cy + 30)); x.strokeStyle = SANGUINE; x.lineWidth = 5; [600, 1000].forEach((a) => { x.beginPath(); x.arc(a, cy, 66, 0, 7); x.stroke(); x.beginPath(); x.moveTo(a, cy + 70); x.lineTo(a, cy + 150); x.stroke(); });
  x.fillStyle = ENCRE; coord(x, [2, 1, 1], 600, cy + 230, 84); coord(x, [2, 1, 2], 1000, cy + 230, 84); police(x, 63, F.main); para(x, 'Le premier 1 de la ligne 2, puis le second. Attention, la première ligne porte le numéro 0.', 160, cy + 400, 1080, 88); numero(x, 3); return c;
}
function page4() {
  const [c, x] = papier(LARG, HAUT, 21); x.fillStyle = ENCRE; police(x, 80, F.titre); centre(x, 'Du bon usage du verre', LARG / 2, 240); filet(x, LARG / 2 - 170, 290, 340); police(x, 65, F.main);
  let y = para(x, 'Le verre n’écrit rien. Il a autant de fenêtres que mon triangle a de nombres, rangées de la même façon. On le pose sur une page, équerres contre équerres, et on regarde ce qui se trouve dessous.', 160, 420, 1080, 90); y = para(x, 'Il porte le numéro de la page qui l’intéresse. Quant au livre, mon triangle s’en souvient mieux que moi.', 160, y + 40, 1080, 90);
  x.strokeStyle = ENCRE; x.lineWidth = 4; for (let n = 0; n < 5; n++) for (let j = 0; j <= n; j++) { x.beginPath(); x.arc(700 + (2 * j - n) * 62, 1240 + n * 100, 46, 0, 7); x.stroke(); } numero(x, 4); return c;
}
/** Coordonnée (n, vᵢ) avec petit indice en bas à droite. */
export function coord(x: X, [n, v, i]: readonly number[], cx: number, y: number, t: number) {
  const a = `(${n}, ${v}`, f1 = `500 ${t}px ${F.livre}, serif`, f2 = `600 ${t * 0.58}px ${F.livre}, serif`; x.font = f1; const w = x.measureText(a).width, p = x.measureText(')').width; x.font = f2; const s = x.measureText(String(i)).width, d = cx - (w + s + p + t * 0.06) / 2;
  x.textAlign = 'left'; x.font = f1; x.fillText(a, d, y); x.font = f2; x.fillText(String(i), d + w + t * 0.03, y + t * 0.2); x.font = f1; x.fillText(')', d + w + s + t * 0.06, y);
}
function triangle() {
  const W = 1700, H = 1500, [c, x] = papier(W, H, 22, [230, 212, 170]); x.strokeStyle = SEPIA; x.lineWidth = 5; x.strokeRect(44, 44, W - 88, H - 88); x.fillStyle = ENCRE; police(x, 80, F.titre); centre(x, 'Les XII livres de l’Énéide', W / 2, 175); filet(x, W / 2 - 200, 220, 400);
  for (let n = 0; n < 10; n++) { const y = 340 + n * 112, l = pascal(n); x.fillStyle = SANGUINE; police(x, 50, F.livre, 'italic'); centre(x, String(n), 130, y + 16); x.strokeStyle = 'rgba(107,69,38,.18)'; x.lineWidth = 2; x.beginPath(); x.moveTo(175, y); x.lineTo(W - 90, y); x.stroke();
    l.forEach((v, j) => { const a = W / 2 + 40 + (2 * j - n) * 72; x.fillStyle = 'rgba(238,224,188,.95)'; x.strokeStyle = SEPIA; x.lineWidth = 3; x.beginPath(); x.arc(a, y, 52, 0, 7); x.fill(); x.stroke(); x.fillStyle = ENCRE; police(x, 52, F.livre, '500'); centre(x, String(v), a, y + 17); }); }
  return c;
}
export const PARCH = { w: 1700, h: 1000 };
export function parchemin() {
  const { w, h } = PARCH, [c, x] = papier(w, h, 23, [221, 196, 146], 1.3); x.fillStyle = ENCRE; embleme(x, w / 2, 150, 64); x.fillStyle = ENCRE;
  PARCHEMIN.forEach((s, l) => s.forEach((k, i) => coord(x, k, w / 2 + (i - (s.length - 1) / 2) * 262, 390 + l * 200, 78))); return c;
}
/** Bord déchiré : la déchirure traverse les inscriptions des trois lignes. */
export function dechirure(): [number, number][] {
  const r = alea(4242), out: [number, number][] = []; const { w, h } = PARCH;
  const axe = (y: number) => { const p: [number, number][] = [[0, 0.44], [0.33, 0.5], [0.41, 0.462], [0.5, 0.50], [0.58, 0.578], [0.66, 0.55], [0.79, 0.655], [1, 0.6]]; const t = y / h; for (let i = 1; i < p.length; i++) if (t <= p[i][0]) { const f = (t - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return p[i - 1][1] + f * (p[i][1] - p[i - 1][1]); } return 0.6; };
  for (let y = 0; y <= h; y += 20) out.push([axe(y) * w + (r() - 0.5) * 16, y]); return out;
}
export function demiParchemin(k: 1 | 2) {
  const { w, h } = PARCH, c = toile(w, h), x = c.getContext('2d')!, d = dechirure(); x.beginPath(); x.moveTo(k === 1 ? 0 : w, 0); d.forEach((p) => x.lineTo(p[0], p[1])); x.lineTo(k === 1 ? 0 : w, h); x.closePath(); x.save(); x.clip(); x.drawImage(parchemin(), 0, 0); x.restore();
  x.strokeStyle = 'rgba(250,238,205,.75)'; x.lineWidth = 5; x.beginPath(); d.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] + (k === 1 ? -3 : 3), p[1])); x.stroke(); return c;
}
function carton() {
  const [c, x] = papier(1100, 1100, 24, [226, 208, 166]); rose(x, 92, 92, 44); const o = 170, s = 190;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { if (i === CASE_ROUGE[0] - 1 && j === CASE_ROUGE[1] - 1) { pigment(x, '#b3261c', 'vertical', o + j * s, o + i * s, s, s); } x.strokeStyle = ENCRE; x.lineWidth = 5; x.strokeRect(o + j * s, o + i * s, s, s); } return c;
}
/** Petite rose des vents : repère d'orientation commun au plateau percé et au carton. */
export function rose(x: X, cx: number, cy: number, r: number, c = SANGUINE) { x.save(); x.translate(cx, cy); x.fillStyle = c; for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); const l = i % 2 ? r : r * 0.55; x.beginPath(); x.moveTo(0, -l); x.lineTo(l * 0.2, 0); x.lineTo(-l * 0.2, 0); x.fill(); } x.restore(); }

/* ── Écrits secrets ── */
function ecrit(g: number, t: string, corps: string[], dessin?: (x: X) => void) { const [c, x] = papier(LARG, HAUT, g); x.fillStyle = ENCRE; police(x, 80, F.titre); centre(x, t, LARG / 2, 250); filet(x, LARG / 2 - 170, 300, 340); police(x, 63, F.main); let y = 430; for (const p of corps) y = para(x, p, 160, y, 1080, 88, 60) + 26; dessin?.(x); return c; }
const ecrit1 = () => ecrit(31, 'Sur une promenade', ['On me demande à quoi peut servir de compter des ponts. À rien, sans doute, si l’on veut seulement rentrer chez soi.', 'Mais j’ai vu ce jour-là que la distance n’importait pas, ni la largeur du fleuve. Seule comptait la manière dont les lieux se tiennent la main. C’est une géométrie sans mesure, et je crois qu’elle ira loin.'], (x) => { const p = [[1130, 1540], [700, 1540], [270, 1540], [700, 1310], [700, 1770]]; x.strokeStyle = SEPIA; x.lineWidth = 5; [[0, 1], [1, 2], [2, 3], [3, 1], [1, 4]].forEach(([a, b]) => { x.beginPath(); x.moveTo(p[a][0], p[a][1]); x.lineTo(p[b][0], p[b][1]); x.stroke(); }); p.forEach(([a, b]) => { x.fillStyle = '#e8d8b2'; x.beginPath(); x.arc(a, b, 34, 0, 7); x.fill(); x.stroke(); }); });
const ecrit2 = () => ecrit(32, 'Sur ce qui ne change pas', ['Étire un solide, creuse-le, taille ses coins. Les sommets, les arêtes et les faces changent tous à la fois, et pourtant leur compte s’accorde toujours de la même façon.', 'J’ai passé ma vie à chercher ce qui reste quand tout bouge. Je n’ai pas trouvé de meilleure définition du mot vérité.'], (x) => [0, 1, 2].forEach((i) => solideFil(x, 330 + i * 370, 1560, 160, i)));
const lettreFinale = () => { const [c, x] = papier(LARG, HAUT, 33); x.fillStyle = ENCRE; police(x, 72, F.main); let y = para(x, 'Tu as regardé deux fois les mêmes pièces de bois. Tu as repris un chemin que tu croyais connaître. Et lorsque les ferries se sont arrêtés, tu as vu ce que dessinait la promenade.', 160, 420, 1080, 102, 60); y = para(x, 'C’est à ce regard que je voulais confier ces pages. Elles sont à toi.', 160, y + 40, 1080, 102, 60); para(x, 'Leonhard', 900, y + 110, 400, 90); embleme(x, LARG / 2, HAUT - 330, 110, SANGUINE); return c; };
const enveloppe = () => { const [c, x] = papier(1400, 960, 34, [224, 203, 158]); x.strokeStyle = 'rgba(80,50,20,.55)'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.lineTo(700, 540); x.lineTo(1400, 0); x.moveTo(0, 960); x.lineTo(560, 430); x.moveTo(1400, 960); x.lineTo(840, 430); x.stroke(); const g = x.createRadialGradient(670, 500, 10, 700, 530, 130); g.addColorStop(0, '#c53a2b'); g.addColorStop(0.7, '#8c1d15'); g.addColorStop(1, '#5e100c'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283, r = 118 + 9 * Math.sin(i * 2.3) + 6 * Math.cos(i * 1.1); x.lineTo(700 + r * Math.cos(a), 530 + r * Math.sin(a)); } x.fill(); embleme(x, 700, 530, 76, 'rgba(60,8,6,.75)'); return c; };

/* ── Énéide : chaque caractère au centre d'une cellule de largeur fixe ── */
export const LIVRE = { w: 1700, h: 1400, cell: 36, x: 130, y: 400 };
export function pageEneide(i: number): HTMLCanvasElement {
  const L = LIVRE, [c, x] = papier(L.w, L.h, 40 + i, [236, 223, 190]), p = ENEIDE[i - 1]; x.fillStyle = ENCRE;
  if (!p) { police(x, 190, F.titre); centre(x, 'L’Énéide', L.w / 2, 480); police(x, 70, F.titre, 'italic'); centre(x, 'en douze livres', L.w / 2, 610); filet(x, L.w / 2 - 250, 690, 500); police(x, 52, F.titre); centre(x, 'feuilles choisies et mises en français', L.w / 2, 800); embleme(x, L.w / 2, 1090, 130); return c; }
  police(x, 56, F.titre, 'italic'); centre(x, 'L’Énéide', L.w / 2, 170); filet(x, L.w / 2 - 170, 220, 340);
  x.fillStyle = ENCRE; x.font = `500 ${L.cell * 1.62}px ${F.livre}, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const g of glyphes(p.page)) x.fillText(g.c, L.x + g.x * L.cell, L.y + g.y * L.cell); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  equerres(x, SEPIA); police(x, 70, F.livre); centre(x, String(p.page), L.w / 2, L.h - 110); return c;
}
const CADRE = { x0: 8.6, x1: 30.4, y0: -0.9, y1: 10 * GRILLE.interligne + 0.9 };
/** Deux équerres identiques sur la page et sur le verre. */
function equerres(x: X, c: string) { const L = LIVRE, X0 = L.x + CADRE.x0 * L.cell, X1 = L.x + CADRE.x1 * L.cell, Y0 = L.y + CADRE.y0 * L.cell, Y1 = L.y + CADRE.y1 * L.cell, l = 34; x.strokeStyle = c; x.lineWidth = 5; x.beginPath(); x.moveTo(X0, Y0 + l); x.lineTo(X0, Y0); x.lineTo(X0 + l, Y0); x.moveTo(X1, Y1 - l); x.lineTo(X1, Y1); x.lineTo(X1 - l, Y1); x.stroke(); }
/** Le verre, dessiné dans le repère de la page : aligné quand son décalage est nul. */
export function plaqueVerre(): HTMLCanvasElement {
  const L = LIVRE, c = toile(L.w, L.h), x = c.getContext('2d')!, m = 0.9 * L.cell, X0 = L.x + CADRE.x0 * L.cell - m, Y0 = L.y + CADRE.y0 * L.cell - m, W = (CADRE.x1 - CADRE.x0) * L.cell + 2 * m, H = (CADRE.y1 - CADRE.y0) * L.cell + 2 * m;
  const g = x.createLinearGradient(X0, Y0, X0 + W, Y0 + H); g.addColorStop(0, 'rgba(196,216,208,.93)'); g.addColorStop(0.45, 'rgba(222,234,226,.9)'); g.addColorStop(0.55, 'rgba(188,210,204,.93)'); g.addColorStop(1, 'rgba(176,200,196,.95)'); x.fillStyle = g; x.beginPath(); x.roundRect(X0, Y0, W, H, 16); x.fill(); x.strokeStyle = 'rgba(70,100,96,.9)'; x.lineWidth = 5; x.stroke();
  for (const k of cercles()) { const a = L.x + k.x * L.cell, b = L.y + k.y * L.cell, r = GRILLE.rayon * L.cell; x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(44,72,70,.95)'; x.lineWidth = 3.5; x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); }
  equerres(x, 'rgba(40,64,62,.95)'); x.fillStyle = 'rgba(40,64,62,.95)'; police(x, 74, F.livre, '500'); x.fillText(String(PLAQUE.page), X0 + W - 130, Y0 + 100); return c;
}

export interface Doc { faces: (() => HTMLCanvasElement)[]; noms?: string[]; echelle: number }
/** Les grandes toiles sont redessinées à la demande : seules les plus récentes restent en mémoire. */
const recentes: { v?: HTMLCanvasElement }[] = [];
const memo = (f: () => HTMLCanvasElement) => { const c: { v?: HTMLCanvasElement } = {}; return () => { const i = recentes.indexOf(c); if (i >= 0) recentes.splice(i, 1); recentes.push(c); while (recentes.length > 7) recentes.shift()!.v = undefined; return (c.v ??= f()); }; };
const D = (echelle: number, ...f: (() => HTMLCanvasElement)[]): Doc => ({ echelle, faces: f.map(memo) });
/** Verso vierge d'un feuillet. */
const dos = (w: number, h: number, g: number) => () => papier(w, h, g)[0];
/** `echelle` : largeur réelle du feuillet en décimètres. */
export const DOCS: Partial<Record<ItemId, Doc>> = {
  lettre: D(1.5, lettre, dos(LARG, HAUT, 51)), page1: D(1.5, page1, dos(LARG, HAUT, 52)), billet: D(1.3, billet, dos(1400, 1000, 53)), page9: D(1.4, page9, dos(LARG, HAUT, 54)), patrons: D(1.7, patrons), anamorphose: D(1.6, anamorphose),
  f56: D(1.4, page5, page6), page7: D(1.4, page7, dos(LARG, HAUT, 55)), f34: D(1.2, page3, page4), pascal: D(1.0, triangle), parchemin: D(1.6, parchemin), carton: D(1.5, carton), eneide: D(1.6, ...Array.from({ length: ENEIDE.length + 1 }, (_, i) => () => pageEneide(i))),
  ecrits: D(1.3, enveloppe, lettreFinale, ecrit1, ecrit2),
};

/* ── Languettes ── */
export function languette(k: number): HTMLCanvasElement {
  const { w, h } = P5.slot, c = toile(w, h), x = c.getContext('2d')!; x.fillStyle = '#e4d2a4'; x.fillRect(0, 0, w, h); embleme(x, 105, h / 2, 36);
  [...LANGUETTES[k]].forEach((p, i) => { // une seule case peinte, les autres restent nues
    if (p === '.') return; const a = w * (0.17 + (0.83 * i) / 7), l = (w * 0.83) / 7, e = PIGMENTS[p as Pigment]; pigment(x, e.css, e.hachure, a, 0, l, h); x.strokeStyle = 'rgba(40,20,8,.85)'; x.lineWidth = 4; x.strokeRect(a + 2, 2, l - 4, h - 4); });
  x.strokeStyle = 'rgba(60,30,10,.7)'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4);
  // encoches bien visibles sur le bord gauche
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i <= k; i++) { const y = (h * (i + 0.5)) / (k + 1), e = 4.2; x.beginPath(); x.moveTo(-1, y - e); x.lineTo(26, y); x.lineTo(-1, y + e); x.fill(); } return c;
}

/* ── Pièces de bois : fragments des trois dessins, reportés une fois pour toutes ── */
export const PPU = 230;
function dessinPlateau(x: X, id: PlateauId) {
  const m = MARQUES[id]; x.strokeStyle = x.fillStyle = m.encre; x.lineCap = 'round'; x.lineJoin = 'round';
  const e = m.marge, chemins: number[][][] = id === 'plat2' ? [0, 3].map((a) => [[a + e, e], [a + 2 - e, e], [a + 2 - e, 2 - e], [a + e, 2 - e]]) : id === 'plat6' ? [[[e, e], [6 - e, e], [6 - e, 6 - e], [e, 6 - e]]] : [[[e, e], [6 - e, e], [6 - e, 2 - e], [2 - e, 2 - e], [2 - e, 3 + e], [4 - e, 3 + e], [4 - e, 5 - e], [2 - e, 5 - e], [2 - e, 6 + e], [6 - e, 6 + e], [6 - e, 8 - e], [e, 8 - e]]];
  for (const ch of chemins) {
    const trace = () => { x.beginPath(); ch.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.closePath(); x.stroke(); };
    if (m.motif === 'tirets') { x.lineWidth = 0.035; x.setLineDash([0.13, 0.09]); trace(); x.setLineDash([]); }
    else if (m.motif === 'double') { x.lineWidth = 0.075; trace(); x.save(); x.globalCompositeOperation = 'destination-out'; x.restore(); x.strokeStyle = '#e6c58f'; x.lineWidth = 0.028; trace(); x.strokeStyle = m.encre; }
    else { x.lineWidth = 0.014; trace(); ch.forEach((p, i) => { const q = ch[(i + 1) % ch.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 0.145); for (let k = 0; k < n; k++) { x.beginPath(); x.arc(p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n, 0.032, 0, 7); x.fill(); } }); }
  }
  x.textAlign = 'center'; x.textBaseline = 'middle'; for (const t of m.textes) { x.save(); x.translate(t.cx, t.cy); x.scale(0.01, 0.01); x.font = `700 ${t.taille * 100}px ${F.livre}, serif`; const b = x.measureText(t.texte); x.fillText(t.texte, 0, (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2); x.restore(); }
}
/** Dessin transparent des marques d'une pièce, dans ses coordonnées locales. */
export function marquesPiece(id: PieceId): HTMLCanvasElement {
  const { w, h } = PIECES[id], c = toile(w * PPU, h * PPU), x = c.getContext('2d')!;
  for (const pl of ['plat2', 'plat6', 'platE'] as PlateauId[]) { const pose = POSES[pl][id]; if (!pose) continue; const [a, b, cc, d, e, f] = plateauVersLocal(id, pose); x.setTransform(a * PPU, b * PPU, cc * PPU, d * PPU, e * PPU, f * PPU); dessinPlateau(x, pl); x.setTransform(1, 0, 0, 1, 0, 0); }
  return c;
}
/** Fond du cadre : le filet peint indique la famille de marques à prolonger. */
export function fondPlateau(id: PlateauId, b = 0.42): HTMLCanvasElement {
  const { w, h, rects } = PLATEAUX[id], k = 160, c = toile((w + 2 * b) * k, (h + 2 * b) * k), x = c.getContext('2d')!, m = MARQUES[id]; x.setTransform(k, 0, 0, k, b * k, b * k);
  x.strokeStyle = x.fillStyle = m.encre; x.beginPath(); for (const r of rects) x.rect(...r); 
  const dans = (a: number, d: number) => rects.some((r) => a > r[0] - 1e-6 && a < r[0] + r[2] + 1e-6 && d > r[1] - 1e-6 && d < r[1] + r[3] + 1e-6);
  const g = 0.2; for (let a = -g; a <= w + g + 1e-6; a += 0.1) for (let d = -g; d <= h + g + 1e-6; d += 0.1) { if (dans(a, d)) continue; const pres = [[g, 0], [-g, 0], [0, g], [0, -g], [g, g], [g, -g], [-g, g], [-g, -g]].some(([p, q]) => dans(a + p, d + q)), loin = [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]].some(([p, q]) => dans(a + p, d + q)); if (!pres || loin) continue; const n = Math.round(a * 10) + Math.round(d * 10); if (m.motif === 'perles' ? n % 2 : m.motif === 'tirets' ? ((n % 4) + 4) % 4 > 1 : false) continue; x.beginPath(); x.arc(a, d, m.motif === 'double' ? 0.055 : 0.045, 0, 7); x.fill(); if (m.motif === 'double') { x.fillStyle = '#d9b27c'; x.beginPath(); x.arc(a, d, 0.02, 0, 7); x.fill(); x.fillStyle = m.encre; } }
  return c;
}

/* ── Gravures : symboles des jetons et du cylindre ── */
export function symbole(x: X, s: string, cx: number, cy: number, t: number, c = ENCRE) {
  x.save(); x.fillStyle = c; if (s === 'etoile8') { x.translate(cx, cy); x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 - Math.PI / 2, r = i % 2 ? t * 0.2 : t * 0.46; x.lineTo(r * Math.cos(a), r * Math.sin(a)); } x.closePath(); x.fill(); } else { x.font = `600 ${t}px ${F.livre}, "Times New Roman", serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const b = x.measureText(s); x.fillText(s, cx, cy + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2); } x.restore();
}
/** Bande déroulée du cylindre : une ligne par correspondance (u = tour, v = longueur). */
export function bandeCylindre(): HTMLCanvasElement {
  const N = CYLINDRE.length, W = 2400, H = 1000, c = toile(W, H), x = c.getContext('2d')!; x.fillStyle = '#dcc593'; x.fillRect(0, 0, W, H);
  CYLINDRE.forEach((k, i) => { x.save(); x.translate((i * W) / N, 0); x.rotate(Math.PI / 2); x.strokeStyle = SEPIA; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -W / N / 2); x.lineTo(H, -W / N / 2); x.stroke(); for (const d of [0, W]) { x.save(); x.translate(0, i === 0 && d ? -d : 0); x.save(); x.translate(230, 0); x.scale(0.405, 1); symbole(x, k.symbole, 0, 0, 190); x.restore(); x.translate(674, 0); x.scale(0.405, 1); x.fillStyle = ENCRE; x.font = `500 158px ${F.livre}, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k.date, 0, 8); x.restore(); } x.restore(); }); return c;
}

/* ── Portrait gravé : volumes en gris puis tailles dont l'épaisseur suit la lumière ── */
export function portrait(): HTMLCanvasElement {
  const W = 700, H = 860, g = toile(W, H), x = g.getContext('2d', { willReadFrequently: true })!; x.fillStyle = '#8d8d8d'; x.fillRect(0, 0, W, H);
  const ov = (cx: number, cy: number, a: number, b: number, c: string, rot = 0, flou = 0) => { x.save(); x.filter = flou ? `blur(${flou}px)` : 'none'; x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, a, b, rot, 0, 7); x.fill(); x.restore(); };
  const forme = (p: number[][], c: string, flou = 0) => { x.save(); x.filter = flou ? `blur(${flou}px)` : 'none'; x.fillStyle = c; x.beginPath(); p.forEach((q, i) => (i ? x.quadraticCurveTo(q[0], q[1], q[2], q[3]) : x.moveTo(q[0], q[1]))); x.closePath(); x.fill(); x.restore(); };
  ov(430, 300, 330, 380, '#b9b9b9', 0, 60);
  forme([[60, 860], [70, 690, 230, 620], [350, 570, 470, 620], [640, 690, 660, 860]], '#4c4c4c'); forme([[250, 860], [280, 700, 330, 620], [380, 720, 370, 860]], '#777', 8); forme([[440, 860], [470, 720, 440, 630], [560, 700, 590, 860]], '#333', 14);
  forme([[270, 640], [330, 560, 430, 610], [440, 700, 390, 800], [330, 760, 270, 640]], '#ececec', 3); [0, 1, 2, 3].forEach((i) => forme([[300 + i * 28, 640], [310 + i * 26, 710, 335 + i * 16, 770], [322 + i * 25, 700, 308 + i * 28, 640]], '#9a9a9a', 3));
  forme([[285, 520], [290, 610, 350, 650], [420, 640, 430, 520]], '#a8a8a8', 5);
  ov(345, 400, 122, 165, '#dedede'); ov(420, 430, 66, 140, '#8f8f8f', 0.1, 24); ov(300, 440, 50, 60, '#f3f3f3', 0, 22); ov(340, 548, 66, 34, '#d2d2d2', 0, 10); ov(350, 588, 72, 20, '#8b8b8b', 0, 12);
  // bonnet drapé
  forme([[200, 350], [170, 190, 300, 135], [450, 90, 515, 220], [560, 330, 500, 430], [470, 350, 440, 325], [340, 262, 238, 322], [220, 340, 200, 350]], '#cfcfcf'); [[230, 300, 330, 160, 470, 200], [225, 325, 340, 210, 500, 290], [260, 200, 380, 130, 500, 240], [300, 160, 420, 190, 510, 380]].forEach((p) => { x.save(); x.filter = 'blur(4px)'; x.strokeStyle = '#6a6a6a'; x.lineWidth = 15; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[2], p[3], p[4], p[5]); x.stroke(); x.restore(); }); forme([[470, 300], [560, 330, 520, 470], [470, 480, 480, 400]], '#666', 9);
  // traits du visage, de trois quarts
  const tr = (p: number[], c: string, l: number, f = 1.5) => { x.save(); x.filter = `blur(${f}px)`; x.strokeStyle = c; x.lineWidth = l; x.lineCap = 'round'; x.beginPath(); x.moveTo(p[0], p[1]); x.quadraticCurveTo(p[2], p[3], p[4], p[5]); x.stroke(); x.restore(); };
  tr([248, 362, 278, 340, 308, 358], '#444', 11); tr([350, 356, 385, 338, 422, 362], '#444', 11); ov(281, 388, 24, 12, '#f2f2f2'); ov(385, 390, 25, 9, '#d8d8d8'); ov(277, 389, 10, 10, '#1c1c1c'); ov(383, 391, 8, 8, '#4a4a4a'); tr([254, 384, 282, 368, 309, 387], '#2c2c2c', 6); tr([358, 386, 386, 372, 414, 390], '#2c2c2c', 7); tr([258, 404, 284, 414, 306, 402], '#8a8a8a', 6, 3); tr([362, 406, 388, 414, 412, 402], '#777', 6, 3);
  tr([322, 370, 306, 440, 292, 462], '#a0a0a0', 12, 5); tr([290, 462, 306, 484, 336, 466], '#5c5c5c', 8, 2.5); ov(306, 452, 13, 14, '#fff', 0, 5); tr([284, 512, 312, 502, 356, 512], '#3f3f3f', 7, 1.5); tr([294, 530, 318, 540, 344, 528], '#8a8a8a', 8, 4); tr([272, 470, 262, 495, 274, 516], '#a5a5a5', 7, 4); tr([356, 466, 376, 492, 366, 520], '#8c8c8c', 9, 5);
  const d = x.getImageData(0, 0, W, H).data, S = 2, [c, y] = papier(W * S, H * S, 61, [231, 219, 190]); y.fillStyle = '#241a14';
  const lum = (a: number, b: number) => { const i = ((Math.min(H - 1, Math.max(0, b | 0)) * W + Math.min(W - 1, Math.max(0, a | 0))) * 4); return d[i] / 255; };
  const dansOv = (a: number, b: number) => ((a - 350) / 312) ** 2 + ((b - 425) / 392) ** 2 < 1;
  const tailles = (ang: number, pas: number, seuil: number) => { const ca = Math.cos(ang), sa = Math.sin(ang); for (let v = -900; v < 900; v += pas) for (let u = -900; u < 900; u += 1.5) { const cr = v + 7 * Math.sin(u / 62), a = 350 + u * ca - cr * sa, b = 430 + u * sa + cr * ca; if (!dansOv(a, b)) continue; const t = Math.max(0, seuil - lum(a, b)) / seuil, e = t * pas * 0.92; if (e > 0.18) y.fillRect(a * S, (b - e / 2) * S, 3.4, e * S); } };
  tailles(0.12, 5, 1.0); tailles(-0.95, 5.5, 0.52); tailles(0.95, 5.5, 0.3);
  y.strokeStyle = '#241a14'; y.lineWidth = 7; y.beginPath(); y.ellipse(700, 850, 628, 790, 0, 0, 7); y.stroke(); y.lineWidth = 2; y.beginPath(); y.ellipse(700, 850, 646, 810, 0, 0, 7); y.stroke(); return c;
}
/** Planche de géométrie décorative. */
export function planche(k: number): HTMLCanvasElement {
  const W = 900, H = 1150, [c, x] = papier(W, H, 70 + k, [222, 207, 170]), r = alea(500 + k); x.strokeStyle = SEPIA; x.lineWidth = 4; x.strokeRect(40, 40, W - 80, H - 80); x.lineWidth = 2.5; x.strokeStyle = ENCRE; const cx = W / 2, cy = 480;
  if (k === 0) { for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(cx + 130 * Math.cos((i * Math.PI) / 6), cy + 130 * Math.sin((i * Math.PI) / 6), 130, 0, 7); x.stroke(); } x.beginPath(); x.arc(cx, cy, 260, 0, 7); x.stroke(); }
  else if (k === 1) { x.strokeRect(cx - 300, cy - 180, 600, 371); let a = cx - 300, b = cy - 180, w = 600, h = 371; for (let i = 0; i < 8; i++) { const s = Math.min(w, h); x.strokeRect(a, b, s, s); x.beginPath(); const q = i % 4; x.arc(a + (q === 0 || q === 3 ? s : 0), b + (q < 2 ? s : 0), s, [Math.PI, -Math.PI / 2, 0, Math.PI / 2][q], [1.5 * Math.PI, 0, Math.PI / 2, Math.PI][q]); x.stroke(); if (w > h) { if (q === 0) a += s; w -= s; } else { if (q === 1) b += s; h -= s; } } }
  else if (k === 2) { [0, 1, 2].forEach((i) => solideFil(x, 250 + (i % 2) * 400 - (i === 2 ? -200 : 0), 330 + (i === 2 ? 330 : 0), 165, i)); }
  else { x.beginPath(); x.moveTo(cx - 280, cy + 180); x.lineTo(cx + 260, cy + 180); x.lineTo(cx - 60, cy - 260); x.closePath(); x.stroke(); const P = [[cx - 280, cy + 180], [cx + 260, cy + 180], [cx - 60, cy - 260]]; P.forEach((p, i) => { const a = P[(i + 1) % 3], b = P[(i + 2) % 3]; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); x.stroke(); }); x.beginPath(); x.arc(cx - 27, cy + 33, 70, 0, 7); x.stroke(); }
  x.strokeStyle = 'rgba(43,26,16,.7)'; x.lineWidth = 2; for (let l = 0; l < 6; l++) { x.beginPath(); let a = 130; x.moveTo(a, 860 + l * 36); while (a < W - 140 - (l === 5 ? 300 : 0)) { a += 7 + r() * 9; x.lineTo(a, 860 + l * 36 + (r() - 0.5) * 13); } x.stroke(); } return c;
}

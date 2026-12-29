import * as THREE from 'three';
import { SERRURES, type Dir, type LockId } from '../data';
import { bloc, groupe, mesh, M, tige, boule, tour } from './mat';
import { texDe, toile } from './textures';
import { F } from './docs';

const PI = Math.PI;
export interface Serrure { id: LockId; g: THREE.Group; largeur: number; molettes: THREE.Object3D[]; regler(m: number[], ouverte: boolean, net?: boolean): void; levier?(d: Dir | null): void; refus(): void; maj(dt: number): boolean }

const _chif = new Map<string, THREE.MeshStandardMaterial>();
/** Bande des chiffres ; teintée, elle prend la couleur d'un solide, avec des chiffres clairs ou foncés selon le fond. */
function matChiffres(teinte = '') {
  const deja = _chif.get(teinte); if (deja) return deja;
  const W = 1280, H = 128, c = toile(W, H), x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, H); const fond = teinte || '#efe4c4', k = new THREE.Color(fond), sombre = k.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).l < 0.55, encre = sombre ? '#fff3d8' : '#1a0f08', bord = teinte ? '#' + k.clone().multiplyScalar(0.45).getHexString() : '#a78a55'; g.addColorStop(0, bord); g.addColorStop(0.12, fond); g.addColorStop(0.88, fond); g.addColorStop(1, bord); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = encre; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let d = 0; d <= 10; d++) { x.save(); x.translate((d * W) / 10, H / 2); x.rotate(PI / 2); x.font = `600 104px ${F.livre}, serif`; x.fillText(String(d % 10), 0, 7); x.restore(); x.fillStyle = 'rgba(60,35,12,.8)'; x.fillRect((d + 0.5) * (W / 10) - 3, 0, 6, H); x.fillStyle = encre; }
  const t = texDe(c); t.wrapS = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, metalness: 0.05 }); _chif.set(teinte, m); return m;
}
function gravure(k: 'ferry' | 'pont') {
  const c = toile(160, 110), x = c.getContext('2d')!; x.strokeStyle = x.fillStyle = '#231308'; x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.beginPath();
  if (k === 'ferry') { x.moveTo(18, 66); x.lineTo(142, 66); x.lineTo(118, 94); x.lineTo(42, 94); x.closePath(); x.fill(); x.beginPath(); x.moveTo(78, 60); x.lineTo(78, 10); x.lineTo(118, 54); x.closePath(); x.fill(); }
  else { x.moveTo(12, 52); x.lineTo(148, 52); x.stroke(); x.beginPath(); x.moveTo(12, 92); x.quadraticCurveTo(46, 30, 80, 92); x.quadraticCurveTo(114, 30, 148, 92); x.moveTo(12, 34); x.lineTo(148, 34); x.stroke(); for (const a of [12, 46, 80, 114, 148]) { x.beginPath(); x.moveTo(a, 34); x.lineTo(a, 52); x.stroke(); } }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.103), new THREE.MeshStandardMaterial({ map: texDe(c), transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); return m;
}
function anse(l: number, h: number, r: number) {
  const s = new THREE.CurvePath<THREE.Vector3>(), v = (x: number, y: number) => new THREE.Vector3(x, y, 0), pts = [v(-l, 0), v(-l, h * 0.5), v(-l, h - l * 0.6), v(-l * 0.72, h - l * 0.12), v(0, h), v(l * 0.72, h - l * 0.12), v(l, h - l * 0.6), v(l, h * 0.5), v(l, 0)]; void s;
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4), 48, r, 12), M.acier);
}
/** Cadenas dont le centre est à l'origine, face vers +z, anse vers le haut. */
export function creerSerrure(id: LockId): Serrure {
  const d = SERRURES[id], g = new THREE.Group(); g.userData.tag = `lock:${id}`; let refusT = 0, ouvT = 0, cible = 0;
  const secousse = (dt: number, o: THREE.Object3D) => { if (refusT > 0) { refusT = Math.max(0, refusT - dt); o.rotation.z = Math.sin(refusT * 46) * 0.045 * refusT * 2; return true; } o.rotation.z = 0; return false; };
  const lisse = (a: number, b: number, dt: number) => (Math.abs(a - b) < 1e-3 ? b : a + (b - a) * Math.min(1, dt * 13));
  if (d.type === 'cle') {
    const pl = groupe(); g.add(pl); const s = new THREE.Shape(); s.moveTo(0, 0.52); s.bezierCurveTo(0.42, 0.5, 0.26, 0.16, 0.36, 0); s.bezierCurveTo(0.26, -0.2, 0.36, -0.5, 0, -0.62); s.bezierCurveTo(-0.36, -0.5, -0.26, -0.2, -0.36, 0); s.bezierCurveTo(-0.26, 0.16, -0.42, 0.5, 0, 0.52);
    pl.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), M.laiton)); const t = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), M.noir); t.position.set(0, 0.03, 0.084); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.24), M.noir); f.position.set(0, -0.12, 0.084); pl.add(t, f);
    for (const [a, b] of [[0, 0.4], [0, -0.48]]) { const c = boule(0.04, M.laiton, a, b, 0.08); c.scale.z = 0.5; pl.add(c); }
    const cle = creerCle(id === 'l_coffre' ? 'cle1' : 'cle2'); cle.rotation.y = -PI / 2; cle.position.set(0, 0.03, 0.62); cle.visible = false; const pivot = groupe(cle); pivot.position.y = 0; g.add(pivot);
    return { id, g, largeur: 1.1, molettes: [], regler(_m, o, net) { cible = o ? 1 : 0; cle.visible = o; if (net) ouvT = cible; pivot.rotation.z = -ouvT * PI / 2; }, refus() { refusT = 0.4; }, maj(dt) { const a = secousse(dt, pl), b = ouvT; ouvT = lisse(ouvT, cible, dt * 0.5); pivot.rotation.z = -ouvT * PI / 2; return a || b !== ouvT; } };
  }
  const corps = groupe(); g.add(corps); const suspendu = groupe(); corps.add(suspendu);
  if (d.type === 'levier') {
    const c = mesh(new THREE.CylinderGeometry(0.52, 0.55, 0.26, 56), M.laiton); c.rotation.x = PI / 2; corps.add(c); const an = mesh(new THREE.TorusGeometry(0.5, 0.045, 14, 56), M.laiton, 0, 0, 0.13); corps.add(an); const cuv = mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.02, 40), M.noir, 0, 0, 0.135); cuv.rotation.x = PI / 2; corps.add(cuv); corps.add(mesh(new THREE.TorusGeometry(0.23, 0.024, 10, 40), M.acier, 0, 0, 0.14));
    const fl = new THREE.Shape(); fl.moveTo(0, 0.42); fl.lineTo(0.065, 0.32); fl.lineTo(-0.065, 0.32); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.ShapeGeometry(fl), M.noir); f.rotation.z = (i * PI) / 2; f.position.z = 0.1315; corps.add(f); }
    const lev = groupe(tige(0.05, 0.34, M.acier, 0, 0.17), boule(0.115, M.ebene, 0, 0.38, 0)); lev.rotation.x = PI / 2; const piv = groupe(lev); piv.position.z = 0.1; corps.add(piv);
    const an2 = anse(0.27, 0.62, 0.055); an2.position.y = 0.36; suspendu.add(an2); let vers: Dir | null = null, tl = 0;
    return { id, g, largeur: 1.5, molettes: [], regler(_m, o, net) { cible = o ? 1 : 0; if (net) ouvT = cible; suspendu.position.y = ouvT * 0.22; suspendu.rotation.y = ouvT * 0.6; }, levier(k) { vers = k; tl = 0.26; }, refus() { refusT = 0.4; },
      maj(dt) { const a = secousse(dt, corps), b = ouvT; ouvT = lisse(ouvT, cible, dt); suspendu.position.y = ouvT * 0.22; suspendu.rotation.y = ouvT * 0.6; const act = tl > 0; tl = Math.max(0, tl - dt); const k = Math.sin((tl / 0.26) * PI) * 0.5; piv.rotation.set(vers === 'H' ? -k : vers === 'B' ? k : 0, vers === 'D' ? k : vers === 'G' ? -k : 0, 0); return a || act || b !== ouvT; } };
  }
  const n = d.code.length, pas = 0.185, L = n * pas + 0.18, R = 0.2, rouages: THREE.Object3D[] = [];
  const haut = d.gravures ? 0.2 : 0.09;
  corps.add(bloc(L, haut, 0.36, M.laiton, 0, 0.17 + haut / 2, 0, 0.025), bloc(L, 0.09, 0.36, M.laiton, 0, -0.215, 0, 0.025), bloc(0.085, 0.4, 0.36, M.laiton, -L / 2 + 0.042, 0, 0, 0.02), bloc(0.085, 0.4, 0.36, M.laiton, L / 2 - 0.042, 0, 0, 0.02), bloc(L - 0.1, 0.36, 0.05, M.fer, 0, 0, -0.15, 0.01));
  // repères de lecture : deux flèches rouges à hauteur du chiffre actif
  for (const s of [-1, 1]) { const t = new THREE.Shape(); t.moveTo(0, 0.045); t.lineTo(0, -0.045); t.lineTo(-s * 0.06, 0); const f = new THREE.Mesh(new THREE.ShapeGeometry(t), new THREE.MeshStandardMaterial({ color: 0x8c1d12, roughness: 0.6, side: THREE.DoubleSide })); f.position.set(s * (L / 2 - 0.018), 0, 0.183); corps.add(f); }
  for (let i = 0; i < n; i++) {
    const roue = groupe(); roue.position.set((i - (n - 1) / 2) * pas, 0, 0); roue.userData.tag = `molette:${i}`; const c = mesh(new THREE.CylinderGeometry(R, R, pas - 0.028, 60, 1), [matChiffres(d.teintes?.[i]), M.laiton, M.laiton]); c.rotation.z = PI / 2; const tourne = groupe(c); roue.add(tourne);
    for (const s of [-1, 1]) { const b = mesh(new THREE.TorusGeometry(R - 0.004, 0.011, 8, 40), M.laiton, s * (pas / 2 - 0.016)); b.rotation.y = PI / 2; tourne.add(b); }
    rouages.push(tourne); corps.add(roue); if (d.gravures) { const p = gravure(d.gravures[i]); p.position.set(roue.position.x, 0.17 + haut / 2, 0.184); corps.add(p); }
  }
  const lg = Math.min(0.24, L * 0.3), an = anse(lg, 0.42, 0.042); an.position.set(0, 0.17 + haut - 0.03, -0.03); suspendu.add(an); const but = rouages.map(() => 0);
  const pose = () => { suspendu.position.y = ouvT * 0.17; suspendu.rotation.y = ouvT * 0.7; };
  return { id, g, largeur: L, molettes: rouages, refus() { refusT = 0.4; },
    regler(m, o, net) { cible = o ? 1 : 0; m.forEach((v, i) => { const t = (v * PI) / 5, c = but[i]; let k = t + Math.round((c - t) / (2 * PI)) * 2 * PI; if (net) rouages[i].rotation.x = k; but[i] = k; }); if (net) { ouvT = cible; pose(); } },
    maj(dt) { let a = secousse(dt, corps); rouages.forEach((r, i) => { const b = r.rotation.x; r.rotation.x = lisse(b, but[i], dt * 1.4); a ||= b !== r.rotation.x; }); const b = ouvT; ouvT = lisse(ouvT, cible, dt * 0.7); pose(); return a || b !== ouvT; } };
}
/** Clé couchée le long de x, panneton vers −x. */
export function creerCle(id: 'cle1' | 'cle2') {
  const m = id === 'cle1' ? M.fer : M.laiton, g = groupe(), f = tige(0.042, 0.72, m); f.rotation.z = PI / 2; g.add(f);
  if (id === 'cle1') { for (const [a, b] of [[0.5, 0.1], [0.5, -0.1], [0.63, 0]]) { const t = mesh(new THREE.TorusGeometry(0.1, 0.032, 10, 28), m, a, b); g.add(t); } } else { const t = mesh(new THREE.TorusGeometry(0.17, 0.036, 12, 36), m, 0.53); t.scale.y = 0.8; g.add(t, boule(0.05, m, 0.53)); }
  g.add(tour([[0.0, -0.03], [0.08, -0.03], [0.08, 0.03], [0, 0.03]], m)); const c = g.children.at(-1)!; c.rotation.z = PI / 2; c.position.x = 0.32; g.add(bloc(0.1, 0.17, 0.045, m, -0.27, -0.1, 0, 0.01), bloc(0.05, 0.13, 0.045, m, -0.16, -0.08, 0, 0.01)); if (id === 'cle1') g.add(bloc(0.04, 0.2, 0.045, m, -0.34, -0.11, 0, 0.01)); return g;
}

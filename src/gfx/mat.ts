import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { J, type Jeu } from './textures';

const std = (j: Jeu, o: THREE.MeshStandardMaterialParameters = {}, ns = 1) => new THREE.MeshStandardMaterial({ ...j, normalScale: new THREE.Vector2(ns, ns), roughness: 1, ...o });
const cache: Record<string, THREE.MeshStandardMaterial> = {};
const m = (k: string, f: () => THREE.MeshStandardMaterial) => (cache[k] ??= f());
/** Matières partagées par toute la scène. */
export const M = {
  get noyer() { return m('noyer', () => std(J.noyer())); }, get chene() { return m('chene', () => std(J.chene())); }, get merisier() { return m('merisier', () => std(J.merisier())); },
  get acajou() { return m('acajou', () => std(J.acajou())); }, get buis() { return m('buis', () => std(J.buis())); }, get ebene() { return m('ebene', () => std(J.ebene())); }, get boiserie() { return m('boiserie', () => std(J.boiserie())); },
  get parquet() { return m('parquet', () => std(J.parquet())); }, get cuirVert() { return m('cuirVert', () => std(J.cuirVert())); }, get cuirBrun() { return m('cuirBrun', () => std(J.cuirBrun())); }, get cuirNoir() { return m('cuirNoir', () => std(J.cuirNoir())); }, get cuirRouge() { return m('cuirRouge', () => std(J.cuirRouge())); },
  get pierre() { return m('pierre', () => std(J.pierre())); }, get suie() { return m('suie', () => std(J.suie())); },
  get laiton() { return m('laiton', () => std(J.laiton(), { metalness: 1, envMapIntensity: 1.25 }, 0.5)); }, get fer() { return m('fer', () => std(J.fer(), { metalness: 0.9, envMapIntensity: 1.1 }, 0.8)); }, get etain() { return m('etain', () => std(J.etain(), { metalness: 1 }, 0.5)); },
  get acier() { return m('acier', () => new THREE.MeshStandardMaterial({ color: 0xc9c6c0, metalness: 1, roughness: 0.22, envMapIntensity: 1.3 })); },
  get velours() { return m('velours', () => std(J.velours())); }, get veloursBleu() { return m('veloursBleu', () => std(J.veloursBleu())); }, get lin() { return m('lin', () => std(J.lin())); }, get rideau() { return m('rideau', () => std(J.rideau(), { side: THREE.DoubleSide })); },
  get damas() { return m('damas', () => std(J.damas())); }, get tapis() { return m('tapis', () => std(J.tapis())); },
  get papier() { return m('papier', () => new THREE.MeshStandardMaterial({ color: 0xe3d3ac, roughness: 0.95, side: THREE.DoubleSide })); },
  get tranche() { return m('tranche', () => new THREE.MeshStandardMaterial({ color: 0xcdb987, roughness: 0.95 })); },
  get cire() { return m('cire', () => new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.55, emissive: 0xff9a45, emissiveIntensity: 0.12 })); },
  get rouge() { return m('rouge', () => new THREE.MeshStandardMaterial({ color: 0xa3241b, roughness: 0.5 })); }, get noir() { return m('noir', () => new THREE.MeshStandardMaterial({ color: 0x15100d, roughness: 0.6 })); },
};
/** Réécrit les UV en coordonnées réelles, fil du bois dans la plus grande longueur. */
export function uvReelles(g: THREE.BufferGeometry, echelle = 0.25, tourne?: boolean) {
  g.computeBoundingBox();
  const s = g.boundingBox!.getSize(new THREE.Vector3()), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, d = Math.random() * 7;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let a, b, la, lb;
    if (nx > ny && nx > nz) [a, b, la, lb] = [z, y, s.z, s.y]; else if (ny > nz) [a, b, la, lb] = [x, z, s.x, s.z]; else [a, b, la, lb] = [x, y, s.x, s.y];
    if (tourne ?? lb > la) [a, b] = [b, a];
    uv.setXY(i, a * echelle + d, b * echelle + d * 0.37);
  }
  return g;
}
export function mesh(g: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, ombre = true) {
  const k = new THREE.Mesh(g, mat);
  k.position.set(x, y, z); k.castShadow = ombre; k.receiveShadow = true;
  return k;
}
/** Parallélépipède aux arêtes adoucies. */
export function bloc(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0, r = 0.03, ech = 0.25) {
  return mesh(uvReelles(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), ech), mat, x, y, z);
}
export function tour(profil: [number, number][], mat: THREE.Material, seg = 40) {
  return mesh(new THREE.LatheGeometry(profil.map(([a, b]) => new THREE.Vector2(a, b)), seg), mat);
}
export function tige(r: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, r2 = r, seg = 20) { return mesh(new THREE.CylinderGeometry(r2, r, h, seg), mat, x, y, z); }
export function boule(r: number, mat: THREE.Material, x = 0, y = 0, z = 0) { return mesh(new THREE.SphereGeometry(r, 24, 16), mat, x, y, z); }
export function groupe(...o: THREE.Object3D[]) { const g = new THREE.Group(); if (o.length) g.add(...o); return g; }
/** Baguette moulurée posée le long de x. */
export function moulure(l: number, h: number, p: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(p * 0.45, 0); s.lineTo(p * 0.5, h * 0.2); s.quadraticCurveTo(p * 0.5, h * 0.55, p * 0.85, h * 0.62); s.lineTo(p, h * 0.75); s.lineTo(p, h); s.lineTo(0, h);
  const g = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false, curveSegments: 6 }); g.rotateY(-Math.PI / 2); g.translate(l / 2, 0, 0);
  return mesh(uvReelles(g), mat, x, y, z);
}
/** Ombre de contact peinte, pour asseoir les objets. */
let _omb: THREE.MeshBasicMaterial | null = null;
export function contact(w: number, d: number, x = 0, y = 0.01, z = 0, force = 0.55) {
  if (!_omb) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d')!, im = k.createImageData(128, 128);
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const a = Math.max(0, Math.abs(i / 63.5 - 1) - 0.6) / 0.4, b = Math.max(0, Math.abs(j / 63.5 - 1) - 0.6) / 0.4, t = Math.max(0, 1 - Math.hypot(a, b)); im.data[(j * 128 + i) * 4 + 3] = 255 * t * t * (3 - 2 * t); }
    k.putImageData(im, 0, 0);
    _omb = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, color: 0x000000 });
  }
  const mt = _omb.clone(); mt.opacity = force;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.45, d * 1.45), mt); q.rotation.x = -Math.PI / 2; q.position.set(x, y, z); q.renderOrder = 1; q.raycast = () => {};
  return q;
}

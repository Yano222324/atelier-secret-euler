import * as THREE from 'three';
import type { App } from './app';
/** Lecture seule : où se trouve tel élément à l'écran ? Utilisée uniquement par les essais automatiques. */
export function brancher(a: App) {
  (window as any).__sonde = {
    etat: () => JSON.parse(JSON.stringify(a.e)), vue: () => a.vue.cle, stable: () => !a.s.enMouvement, app: a,
    ou(tag: string, fx = 0.5, fy = 0.5, dans = '') { let r: any = null, rac: THREE.Object3D = a.s.sc; if (dans) a.s.sc.traverseVisible((o) => { if (o.userData.tag === dans) rac = o; }); rac.traverseVisible((o) => { if (r || o.userData.tag !== tag) return; const b = new THREE.Box3().setFromObject(o), p = new THREE.Vector3(b.min.x + (b.max.x - b.min.x) * fx, (b.min.y + b.max.y) / 2, b.min.z + (b.max.z - b.min.z) * fy); r = a.s.ecran(p); }); return r; },
    /** Point de l'élément réellement atteignable par un clic (non masqué). */
    cible(tag: string) { let o0: THREE.Object3D | null = null; a.s.sc.traverseVisible((o) => { if (!o0 && o.userData.tag === tag) o0 = o; }); if (!o0) return null; const b = new THREE.Box3().setFromObject(o0), P: { x: number; y: number; d: number }[] = [], c = b.getCenter(new THREE.Vector3()); for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) for (let k = 0; k <= 8; k++) { const p = new THREE.Vector3(b.min.x + ((b.max.x - b.min.x) * i) / 8, b.min.y + ((b.max.y - b.min.y) * j) / 4, b.min.z + ((b.max.z - b.min.z) * k) / 8), q = a.s.ecran(p); P.push({ ...q, d: p.distanceTo(c) }); } P.sort((u, v) => u.d - v.d); for (const q of P) { if (document.elementFromPoint(q.x, q.y) !== a.s.cv) continue; const t = a.s.toucher(q.x, q.y); if (t?.tags.includes(tag)) return { x: q.x, y: q.y }; } return null; },
    etabli(x: number, y: number, z: number) { return a.s.ecran(a.s.salle.etabli.localToWorld(new THREE.Vector3(x, y, z))); }, pot(x: number, z: number, y = 0.35) { return a.s.ecran(a.s.salle.pot.g.localToWorld(new THREE.Vector3(x, y, z))); },
  };
}

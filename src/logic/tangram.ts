import { PIECES, PLATEAUX, type PieceId, type PlateauId, type Pose, type Pt } from '../data';

/** Dimensions du rectangle englobant après rotation. */
export function dims(id: PieceId, r: number): [number, number] {
  const p = PIECES[id];
  return r % 2 ? [p.h, p.w] : [p.w, p.h];
}
/** Coordonnées locales de la pièce → plateau (rotation horaire par quarts, y vers le bas). */
export function versPlateau(id: PieceId, pose: Pose, [x, y]: Pt): Pt {
  const { w, h } = PIECES[id];
  const q: Pt = pose.r === 0 ? [x, y] : pose.r === 1 ? [h - y, x] : pose.r === 2 ? [w - x, h - y] : [y, w - x];
  return [q[0] + pose.x, q[1] + pose.y];
}
export const polygone = (id: PieceId, pose: Pose): Pt[] => PIECES[id].poly.map((p) => versPlateau(id, pose, p));

export function aire(poly: Pt[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
}
/** Intersection de deux polygones convexes (Sutherland–Hodgman), orientés dans le même sens. */
export function intersection(sujet: Pt[], clip: Pt[]): Pt[] {
  let out = sujet;
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length];
    const cote = (p: Pt) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const inp = out;
    out = [];
    for (let k = 0; k < inp.length; k++) {
      const p = inp[k], q = inp[(k + 1) % inp.length], cp = cote(p), cq = cote(q);
      if (cp >= 0) out.push(p);
      if (cp >= 0 !== cq >= 0) {
        const t = cp / (cp - cq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    }
  }
  return out;
}
export const recouvrement = (a: Pt[], b: Pt[]) => {
  const i = intersection(a, b);
  return i.length < 3 ? 0 : aire(i);
};
const rect = ([x, y, w, h]: [number, number, number, number]): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** Aire de la pièce située à l'intérieur du cadre. */
export const aireDansCadre = (poly: Pt[], plateau: PlateauId) =>
  PLATEAUX[plateau].rects.reduce((s, r) => s + recouvrement(poly, rect(r)), 0);

const TOL = 0.05;
export type Placement = Partial<Record<PieceId, Pose>>;
export type Verdict = 'dedans' | 'dehors' | 'refus';
/** Une pose est admise si elle est entièrement dans le cadre et ne recouvre aucune autre pièce. */
export function verifierPose(plateau: PlateauId, id: PieceId, pose: Pose, autres: Placement): Verdict {
  const poly = polygone(id, pose), dans = aireDansCadre(poly, plateau);
  if (dans < TOL) return 'dehors';
  if (dans < aire(poly) - TOL) return 'refus';
  for (const [k, p] of Object.entries(autres) as [PieceId, Pose][]) if (k !== id && recouvrement(poly, polygone(k, p)) > TOL) return 'refus';
  return 'dedans';
}
/** Accrochage léger : seulement quand la pièce est déjà presque alignée sur le demi-carreau. */
export function accrocher(pose: Pose, seuil = 0.24): Pose {
  const f = (v: number) => (Math.abs(v - Math.round(v * 2) / 2) < seuil ? Math.round(v * 2) / 2 : v);
  return { ...pose, x: f(pose.x), y: f(pose.y) };
}
/** Matrice affine [a,b,c,d,e,f] (convention canvas) : plateau → coordonnées locales de la pièce. */
export function plateauVersLocal(id: PieceId, pose: Pose): [number, number, number, number, number, number] {
  const { w, h } = PIECES[id], { x, y, r } = pose;
  // inverses exactes de versPlateau
  if (r === 0) return [1, 0, 0, 1, -x, -y];
  if (r === 1) return [0, -1, 1, 0, -y, h + x];
  if (r === 2) return [-1, 0, 0, -1, w + x, h + y];
  return [0, 1, -1, 0, w + y, -x];
}

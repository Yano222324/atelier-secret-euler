import { ANAMORPHOSE as A } from '../data';
/** Optique du cylindre poli. Repère : centre de la feuille à l'origine, y vers le haut, z vers l'observateur. */
export interface V3 { x: number; y: number; z: number }
const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });

/** Rayon œil → point : impact sur le cylindre vertical (axe en pot), ou null. */
export function impact(oeil: V3, vers: V3, pot: { x: number; z: number }, r = A.cylindre.r): V3 | null {
  const d = sub(vers, oeil), ox = oeil.x - pot.x, oz = oeil.z - pot.z;
  const a = d.x * d.x + d.z * d.z, b = 2 * (ox * d.x + oz * d.z), c = ox * ox + oz * oz - r * r;
  const D = b * b - 4 * a * c;
  if (D < 0) return null;
  const t = (-b - Math.sqrt(D)) / (2 * a);
  return t <= 0 ? null : { x: oeil.x + t * d.x, y: oeil.y + t * d.y, z: oeil.z + t * d.z };
}
/** Point de la feuille (y = 0) vu par réflexion au point q du cylindre. */
export function reflet(oeil: V3, q: V3, pot: { x: number; z: number }, r = A.cylindre.r): { x: number; z: number } | null {
  const nx = (q.x - pot.x) / r, nz = (q.z - pot.z) / r, d = sub(q, oeil);
  const k = 2 * (d.x * nx + d.z * nz), rx = d.x - k * nx, rz = d.z - k * nz;
  if (d.y >= 0) return null;
  const t = q.y / -d.y;
  return { x: q.x + t * rx, z: q.z + t * rz };
}
/** (u,v) de l'image redressée (u,v dans [0,1], v vers le haut) → point de la feuille, pot en `pot`. */
export function imageVersFeuille(u: number, v: number, pot = A.cible): { x: number; z: number } | null {
  const o = A.oeil, dx = pot.x - o.x, dz = pot.z - o.z, L = Math.hypot(dx, dz);
  const cx = -dz / L, cz = dx / L; // vecteur « droite » vu depuis l'œil
  const s = (u - 0.5) * A.image.w, y = A.image.y0 + v * (A.image.y1 - A.image.y0);
  const q = impact(o, { x: pot.x + cx * s, y, z: pot.z + cz * s }, pot);
  return q && reflet(o, q, pot);
}
/**
 * Déforme une image RGBA source vers la feuille, par triangles (échantillonnage bilinéaire).
 * Le dessin et son reflet proviennent ainsi de la même image.
 */
export function deformer(src: { data: Uint8ClampedArray; width: number; height: number }, W: number, H: number, nu = 90, nv = 90) {
  const out = new Uint8ClampedArray(W * H * 4);
  const pts: ({ x: number; y: number } | null)[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = imageVersFeuille(i / nu, j / nv);
    pts.push(p && { x: (p.x / A.feuille.w + 0.5) * W, y: (p.z / A.feuille.h + 0.5) * H });
  }
  const lire = (u: number, v: number, c: number) => {
    const x = Math.min(src.width - 1.001, Math.max(0, u * (src.width - 1))), y = Math.min(src.height - 1.001, Math.max(0, (1 - v) * (src.height - 1)));
    const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, g = (a: number, b: number) => src.data[(b * src.width + a) * 4 + c];
    return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy;
  };
  const tri = (ia: number, ib: number, ic: number, uv: number[][]) => {
    const a = pts[ia], b = pts[ib], c = pts[ic];
    if (!a || !b || !c) return;
    const det = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    if (Math.abs(det) < 1e-9) return;
    const x0 = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x))), x1 = Math.min(W - 1, Math.ceil(Math.max(a.x, b.x, c.x)));
    const y0 = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y))), y1 = Math.min(H - 1, Math.ceil(Math.max(a.y, b.y, c.y)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const w1 = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / det, w2 = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / det, w0 = 1 - w1 - w2;
      if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
      const u = w0 * uv[0][0] + w1 * uv[1][0] + w2 * uv[2][0], v = w0 * uv[0][1] + w1 * uv[1][1] + w2 * uv[2][1], k = (y * W + x) * 4;
      for (let ch = 0; ch < 4; ch++) out[k + ch] = lire(u, v, ch);
    }
  };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const k = j * (nu + 1) + i, a = [i / nu, j / nv], b = [(i + 1) / nu, j / nv], c = [i / nu, (j + 1) / nv], d = [(i + 1) / nu, (j + 1) / nv];
    tri(k, k + 1, k + nu + 1, [a, b, c]);
    tri(k + 1, k + nu + 2, k + nu + 1, [b, d, c]);
  }
  return { data: out, width: W, height: H };
}

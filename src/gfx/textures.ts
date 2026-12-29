import * as THREE from 'three';

/* Textures procédurales : tout est fabriqué localement, sans fichier externe. */
const P = new Uint8Array(512);
{ let s = 1783; const p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const mod = (a: number, n: number) => a - Math.floor(a / n) * n;
/** Bruit de valeur périodique (px, py = période entière). */
export function bruit(x: number, y: number, px = 256, py = 256) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = mod(xi, px) & 255, x1 = mod(xi + 1, px) & 255, y0 = mod(yi, py) & 255, y1 = mod(yi + 1, py) & 255, p0 = P[x0], p1 = P[x1];
  const a = P[p0 + y0] / 255, b = P[p1 + y0] / 255, c = P[p0 + y1] / 255, d = P[p1 + y1] / 255;
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x: number, y: number, oct: number, px: number, py: number) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * bruit(x, y, px, py); n += a; a *= 0.5; x *= 2; y *= 2; px *= 2; py *= 2; }
  return s / n;
}
export function alea(graine: number) { let s = graine % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export let ANISO = 8;
export const reglerAniso = (n: number) => (ANISO = Math.min(8, n));
export function toile(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function texDe(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO;
  return t;
}
export interface Jeu { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture }
type Px = (u: number, v: number) => [number, number, number, number, number]; // r,g,b (0..1 sRGB), hauteur, rugosité
export function fabriquer(n: number, relief: number, f: Px): Jeu {
  const c = [toile(n, n), toile(n, n), toile(n, n)], x = c.map((k) => k.getContext('2d')!), im = x.map((k) => k.createImageData(n, n)), H = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, [r, g, b, h, ru] = f(i / n, j / n);
    H[k] = h;
    const q = k * 4, D = im[0].data, E = im[2].data; D[q] = r * 255; D[q + 1] = g * 255; D[q + 2] = b * 255; D[q + 3] = 255; E[q + 1] = ru * 255; E[q + 3] = 255;
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const R = j * n, dx = (H[R + (i ? i - 1 : n - 1)] - H[R + (i + 1 < n ? i + 1 : 0)]) * relief, dy = (H[(j + 1 < n ? j + 1 : 0) * n + i] - H[(j ? j - 1 : n - 1) * n + i]) * relief, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), q = (R + i) * 4, D = im[1].data;
    D[q] = (dx * l * 0.5 + 0.5) * 255; D[q + 1] = (dy * l * 0.5 + 0.5) * 255; D[q + 2] = (l * 0.5 + 0.5) * 255; D[q + 3] = 255;
  }
  x.forEach((k, i) => k.putImageData(im[i], 0, 0));
  const t = c.map((k, i) => { const q = texDe(k, i === 0); q.wrapS = q.wrapT = THREE.RepeatWrapping; return q; });
  return { map: t[0], normalMap: t[1], roughnessMap: t[2] };
}
type C3 = [number, number, number];
const hex = (h: number): C3 => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const mix = (a: C3, b: C3, t: number): C3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Bois : fil dans le sens de u. */
export const bois = (clair: number, sombre: number, rug = 0.5, n = 512) => fabriquer(n, 0.85, (u, v) => {
  const w = fbm(u * 3, v * 5, 3, 3, 5), a = fbm(u * 4, v * 34 + w * 5, 4, 4, 256), f = fbm(u * 9, v * 110, 2, 9, 110), veine = 0.5 + 0.5 * Math.sin((v * 9 + w * 2.6) * Math.PI * 2);
  let t = cl(0.62 * a + 0.24 * veine + 0.3 * f - 0.12);
  const pore = f < 0.27 ? 0.35 : 0;
  return [...mix(hex(clair), hex(sombre), cl(t + pore)), 0.55 * f + 0.3 * a - pore * 0.6, cl(rug + 0.22 * (a - 0.5) + pore * 0.25)] as any;
});
export const parquet = () => fabriquer(1024, 2.2, (u, v) => {
  const L = 6, l = Math.floor(v * L), dec = P[l + 7] / 255, uu = mod(u + dec, 1), seg = Math.floor(uu * 2), id = P[l * 7 + seg * 31] / 255, fv = mod(v * L, 1), fu = mod(uu * 2, 1);
  const joint = Math.min(fv, 1 - fv) * 26, jb = Math.min(fu, 1 - fu) * 170, j = cl(Math.min(joint, jb));
  const a = fbm(u * 5 + id * 9, v * 60 + id * 40, 4, 256, 256), f = fbm(u * 14, v * 240, 2, 256, 256);
  const c = mix(mix(hex(0x80583a), hex(0x38200f), cl(a * 1.1 + 0.25 * f - 0.15)), hex(0x24130a), id * 0.42);
  return [...mix(hex(0x0d0704), c, 0.15 + 0.85 * j), j * 0.8 + 0.25 * f, 0.42 + 0.3 * a + (1 - j) * 0.3] as any;
});
export const cuir = (c: number, s: number) => fabriquer(512, 2.4, (u, v) => {
  let d1 = 9, d2 = 9; const N = 42, x = u * N, y = v * N, xi = Math.floor(x), yi = Math.floor(y);
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = mod(xi + i, N), b = mod(yi + j, N), px = xi + i + P[P[a] + b] / 255, py = yi + j + P[P[a + 90] + b] / 255, d = Math.hypot(px - x, py - y); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  const g = cl((d2 - d1) * 2.4), t = fbm(u * 5, v * 5, 4, 5, 5);
  return [...mix(hex(s), hex(c), cl(0.25 + 0.4 * g + 0.7 * (t - 0.25))), g * 0.9, 0.62 - 0.2 * t + 0.15 * (1 - g)] as any;
});
export const pierre = (c: number, s: number) => fabriquer(512, 3, (u, v) => {
  const a = fbm(u * 6, v * 6, 5, 6, 6), b = fbm(u * 40, v * 40, 3, 40, 40), trou = b < 0.3 ? (0.3 - b) * 3 : 0;
  return [...mix(hex(c), hex(s), cl(a * 1.3 - 0.25 + trou)), a * 0.8 + b * 0.5 - trou, 0.9] as any;
});
export const metal = (c: number, s: number, rug: number) => fabriquer(512, 0.7, (u, v) => {
  const a = fbm(u * 5, v * 5, 5, 5, 5), r = fbm(u * 3, v * 150, 2, 3, 150), pat = cl((a - 0.52) * 4);
  return [...mix(hex(c), hex(s), pat * 0.75), 0.3 * r + 0.5 * a, cl(rug + 0.3 * pat + 0.16 * (r - 0.5))] as any;
});
export const tissu = (c: number, s: number) => fabriquer(256, 1.6, (u, v) => {
  const w = 0.5 + 0.25 * (Math.sin(u * Math.PI * 128) + Math.sin(v * Math.PI * 128)), a = fbm(u * 6, v * 6, 4, 6, 6);
  return [...mix(hex(s), hex(c), cl(0.3 * w + a * 0.8)), w, 0.95] as any;
});
/** Tenture murale : damas ton sur ton. */
export const damas = () => fabriquer(512, 0.8, (u, v) => {
  const g = (x: number, y: number) => { x = mod(x, 1) - 0.5; y = mod(y, 1) - 0.5; const r = Math.hypot(x * 1.25, y), a = Math.atan2(x, y); return r < 0.3 + 0.13 * Math.cos(4 * a) && !(r > 0.13 + 0.05 * Math.cos(4 * a) && r < 0.2 + 0.09 * Math.cos(4 * a)) ? 1 : 0; };
  const m = Math.max(g(u * 2, v * 2), g(u * 2 + 0.5, v * 2 + 0.5)), t = fbm(u * 4, v * 4, 4, 4, 4), f = bruit(u * 200, v * 256, 200, 256);
  return [...mix(mix(hex(0x47564a), hex(0x35423a), m), hex(0x231f18), 0.5 * t + 0.08 * f), m * 0.6 + 0.2 * f, 0.92 - 0.24 * m] as any;
});
export const tapis = () => fabriquer(1024, 1.2, (u, v) => {
  const x = Math.abs(u - 0.5) * 2, y = Math.abs(v - 0.5) * 2, b = Math.max(x, y), n = bruit(u * 256, v * 256), t = fbm(u * 8, v * 8, 3, 8, 8);
  const q = Math.sin(u * 50) * Math.sin(v * 50), r = Math.hypot(x, y * 1.1), a = Math.atan2(y, x), fleur = Math.cos(8 * a) * 0.1 + 0.5;
  let c: C3 = hex(0x5b1d1a);
  if (b > 0.93) c = hex(0x1d2438); else if (b > 0.89) c = hex(0xa98a52); else if (b > 0.74) c = q > 0.35 ? hex(0xa5814b) : q < -0.4 ? hex(0x6d2620) : hex(0x202b45); else if (b > 0.71) c = hex(0xa98a52);
  else if (r < fleur) c = r < fleur * 0.55 ? hex(0x7c3128) : r > fleur * 0.92 ? hex(0xa98a52) : hex(0x25324c); else if (q > 0.72) c = hex(0xa98a52); else if (q < -0.75) c = hex(0x2f3d55);
  return [...mix(c, hex(0x120c0a), 0.25 * n + 0.45 * t), n, 0.97] as any;
});

let _env: Record<string, Jeu> = {};
const memo = (k: string, f: () => Jeu) => (_env[k] ??= f());
export const J = {
  noyer: () => memo('noyer', () => bois(0x8a5a34, 0x2f180b, 0.42, 1024)),
  chene: () => memo('chene', () => bois(0x9b6d42, 0x4a2b15, 0.55)),
  merisier: () => memo('merisier', () => bois(0x9d4f2b, 0x4c1d0e, 0.4)),
  acajou: () => memo('acajou', () => bois(0x6e2c18, 0x260b06, 0.36)),
  buis: () => memo('buis', () => bois(0xd9b27c, 0xa67843, 0.5)),
  ebene: () => memo('ebene', () => bois(0x33271f, 0x0f0a08, 0.36)),
  boiserie: () => memo('boiserie', () => bois(0x59402a, 0x25170d, 0.5, 1024)),
  parquet: () => memo('parquet', parquet), cuirVert: () => memo('cuirVert', () => cuir(0x35513f, 0x14231a)), cuirBrun: () => memo('cuirBrun', () => cuir(0x7a4a2a, 0x2c170b)),
  cuirNoir: () => memo('cuirNoir', () => cuir(0x39312c, 0x100d0b)), cuirRouge: () => memo('cuirRouge', () => cuir(0x7d2a20, 0x2c0c08)),
  pierre: () => memo('pierre', () => pierre(0xb3a68f, 0x6b5f4d)), suie: () => memo('suie', () => pierre(0x2f2622, 0x0c0908)),
  laiton: () => memo('laiton', () => metal(0xe2b765, 0x7d5a27, 0.27)), fer: () => memo('fer', () => metal(0x6f6b68, 0x3a2f28, 0.48)), etain: () => memo('etain', () => metal(0xb4b3ad, 0x716e66, 0.34)),
  velours: () => memo('velours', () => tissu(0x74232c, 0x3b0e14)), veloursBleu: () => memo('veloursBleu', () => tissu(0x2d4266, 0x121c33)), lin: () => memo('lin', () => tissu(0xbda987, 0x7d6a4c)), rideau: () => memo('rideau', () => tissu(0x6b2620, 0x2d0d0b)),
  damas: () => memo('damas', damas), tapis: () => memo('tapis', tapis),
};

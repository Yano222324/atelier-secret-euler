import { ENEIDE, PLAQUE, colonne, type Coord } from '../data';
/** Surface logique partagée par l'impression, le verre et les interactions (en largeurs de cellule). */
export const GRILLE = { colonnes: 40, interligne: 1.86, rayon: 0.86 };
export const centreX = (col: number) => col + 0.5;
export const centreY = (ligne: number) => (ligne + 0.5) * GRILLE.interligne;
export const lignes = (page: number): string[][] => (ENEIDE.find((p) => p.page === page)?.texte ?? '').split('\n').map((l) => [...l]);
/** Positions des caractères réellement dessinés. */
export function glyphes(page: number): { c: string; x: number; y: number }[] {
  return lignes(page).flatMap((l, n) => l.map((c, k) => ({ c, x: centreX(k), y: centreY(n) })));
}
/** Centres des 55 cercles du verre. */
export function cercles(): { n: number; j: number; x: number; y: number }[] {
  const out = [];
  for (let n = 0; n < PLAQUE.lignes; n++) for (let j = 0; j <= n; j++) out.push({ n, j, x: centreX(colonne(n, j)), y: centreY(n) });
  return out;
}
export const pascal = (n: number): number[] => {
  const r = [1];
  for (let k = 0; k < n; k++) r.push((r[k] * (n - k)) / (k + 1));
  return r;
};
/** Rang de la i-ème occurrence de v dans la ligne n. */
export function rang([n, v, i]: Coord): number {
  let vu = 0;
  const l = pascal(n);
  for (let j = 0; j < l.length; j++) if (l[j] === v && ++vu === i) return j;
  return -1;
}

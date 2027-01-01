import {
  CARRE, CONTENANTS, OBJETS, POSES_PIECE, SACHET, SERRURES, TROUS,
  type BoxId, type Dir, type ItemId, type LiaisonId, type LockId, type PieceId, type PlateauId, type Pose, type SpotId, type StripId,
} from '../data';
import { position, autreRive } from './ponts';

export const VERSION = 1;
/** Un objet est à un seul endroit : dans un contenant, posé dans la pièce, en main, ou fixé quelque part. */
export type Lieu = `dans:${BoxId}` | `piece:${SpotId}` | 'main' | 'fixe' | 'absent';
export interface Etat {
  version: number;
  lieu: Record<ItemId, Lieu>;
  /** Documents, dans l'ordre où ils ont été découverts. */
  decouverte: ItemId[];
  serrures: Record<LockId, { ouverte: boolean; molettes: number[]; gestes: Dir[] }>;
  couvercles: Record<BoxId, boolean>;
  plots: Record<number, [number, number] | null>;
  pieces: Record<PieceId, { plateau: PlateauId; pose: Pose } | null>;
  rotations: Record<PieceId, 0 | 1 | 2 | 3>;
  languettes: (StripId | null)[];
  pot: { feuille: boolean; x: number; z: number };
  cylindre: number;
  maquette: { pont: boolean; visite: 0 | 1 | 2; traces: [LiaisonId[], LiaisonId[], LiaisonId[]] };
  marques: Record<'tetra' | 'cube' | 'octa', string[]>;
  verre: { pose: boolean; x: number; y: number };
  page: number;
  notes: string;
  indices: Record<string, number>;
  victoire: boolean;
}
export const PIECE_IDS: PieceId[] = ['A1', 'A2', 'B1', 'B2', 'C', 'D', 'P'];
export const STRIP_IDS: StripId[] = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'];

export function nouvellePartie(): Etat {
  const lieu = {} as Etat['lieu'];
  for (const id of Object.keys(OBJETS) as ItemId[]) lieu[id] = 'absent';
  for (const [b, d] of Object.entries(CONTENANTS)) for (const it of d.contenu) lieu[it] = `dans:${b as BoxId}`;
  for (const [it, s] of Object.entries(POSES_PIECE)) lieu[it as ItemId] = `piece:${s!}`;
  const serrures = {} as Etat['serrures'];
  for (const [id, d] of Object.entries(SERRURES)) serrures[id as LockId] = { ouverte: false, molettes: d.type === 'molettes' ? [...d.code].map(() => 0) : [], gestes: [] };
  const couvercles = {} as Etat['couvercles'];
  for (const [b, d] of Object.entries(CONTENANTS)) couvercles[b as BoxId] = !!d.ouvert;
  return {
    version: VERSION, lieu, decouverte: [], serrures, couvercles,
    plots: Object.fromEntries(SACHET.map((n) => [n, null])),
    pieces: Object.fromEntries(PIECE_IDS.map((p) => [p, null])) as Etat['pieces'],
    rotations: { A1: 1, A2: 3, B1: 2, B2: 1, C: 0, D: 1, P: 0 },
    languettes: Array(7).fill(null),
    pot: { feuille: false, x: 0.75, z: 0.35 },
    cylindre: 3,
    maquette: { pont: false, visite: 0, traces: [[], [], []] },
    marques: { tetra: [], cube: [], octa: [] },
    verre: { pose: false, x: 6, y: 4 },
    page: 0, notes: '', indices: {}, victoire: false,
  };
}

/* ── Accessibilité : déduite de l'arbre des contenants ── */
export function boiteAccessible(e: Etat, b: BoxId): boolean {
  return CONTENANTS[b].lieu === 'piece' || objetVisible(e, b as ItemId);
}
/** L'objet peut être vu et touché : en main, posé, ou dans un contenant ouvert lui-même accessible. */
export function objetVisible(e: Etat, id: ItemId): boolean {
  const l = e.lieu[id];
  if (l === 'absent') return false;
  if (!l.startsWith('dans:')) return true;
  const b = l.slice(5) as BoxId;
  return e.couvercles[b] && boiteAccessible(e, b);
}
export const enMain = (e: Etat, id: ItemId) => e.lieu[id] === 'main';
export const verrouillee = (e: Etat, b: BoxId) => CONTENANTS[b].serrures.some((l) => !e.serrures[l].ouverte);
export const contenu = (e: Etat, b: BoxId) => CONTENANTS[b].contenu.filter((i) => e.lieu[i] === `dans:${b}`);
export const boiteDe = (l: LockId) => (Object.keys(CONTENANTS) as BoxId[]).find((b) => CONTENANTS[b].serrures.includes(l))!;

function consigner(e: Etat, id: ItemId) {
  if (OBJETS[id].genre === 'document' && !e.decouverte.includes(id)) e.decouverte.push(id);
}
export function prendre(e: Etat, id: ItemId): boolean {
  const l = e.lieu[id];
  if (!objetVisible(e, id) || l === 'main' || l === 'fixe') return false;
  e.lieu[id] = 'main';
  consigner(e, id);
  return true;
}
/** Soulève le couvercle. Refusé tant qu'une serrure tient encore. */
export function ouvrirCouvercle(e: Etat, b: BoxId): boolean {
  if (!boiteAccessible(e, b) || verrouillee(e, b)) return false;
  e.couvercles[b] = true;
  // Les feuillets sont consignés à l'ouverture : l'ordre de découverte ne dépend pas de l'objet saisi en premier.
  for (const i of contenu(e, b)) consigner(e, i);
  return true;
}
export function fermerCouvercle(e: Etat, b: BoxId) { if (!CONTENANTS[b].ouvert) e.couvercles[b] = false; }

export function tourner(e: Etat, l: LockId, i: number, d: number) {
  const s = e.serrures[l];
  if (!s.ouverte) s.molettes[i] = (((s.molettes[i] + d) % 10) + 10) % 10;
}
export function gesteLevier(e: Etat, l: LockId, d: Dir) {
  const s = e.serrures[l];
  if (!s.ouverte && s.gestes.length < 24) s.gestes.push(d);
}
/** Action « Ouvrir » sur un cadenas à molettes ou à levier. */
export function essayer(e: Etat, l: LockId): boolean {
  const s = e.serrures[l], d = SERRURES[l];
  if (s.ouverte) return true;
  if (!boiteAccessible(e, boiteDe(l)) || d.type === 'cle') return false;
  const ok = d.type === 'molettes' ? s.molettes.join('') === d.code : s.gestes.join('') === d.code.join('');
  if (ok) s.ouverte = true;
  else if (d.type === 'levier') s.gestes = [];
  return ok;
}
export function appliquerCle(e: Etat, l: LockId, cle: ItemId): boolean {
  const d = SERRURES[l];
  if (d.type !== 'cle' || !enMain(e, cle) || d.cle !== cle || e.serrures[l].ouverte) return false;
  e.serrures[l].ouverte = true;
  e.lieu[cle] = 'fixe';
  return true;
}

/** Avancement déduit de l'état : seules les boîtes déjà vues sont nommées. */
export function progression(e: Etat) {
  const B = (Object.keys(CONTENANTS) as BoxId[]).filter((b) => CONTENANTS[b].serrures.length), vues = B.filter((b) => boiteAccessible(e, b)), S = Object.values(e.serrures);
  return { total: S.length, ouvertes: S.filter((s) => s.ouverte).length, cachees: B.length - vues.length, boites: vues.map((id) => ({ id, serrures: CONTENANTS[id].serrures.map((l) => ({ id: l, ouverte: e.serrures[l].ouverte })) })) };
}

/* ── Carré ── */
export const grillePlots = (e: Etat): (number | null)[][] =>
  CARRE.map((r, i) => r.map((p, j) => (TROUS.some(([a, b]) => a === i + 1 && b === j + 1) ? Number(Object.keys(e.plots).find((n) => e.plots[+n]?.[0] === i + 1 && e.plots[+n]?.[1] === j + 1) ?? 0) || null : p.n)));
export function poserPlot(e: Etat, n: number, trou: [number, number] | null): boolean {
  if (!(n in e.plots)) return false;
  if (trou) {
    if (!TROUS.some(([a, b]) => a === trou[0] && b === trou[1])) return false;
    const occ = Object.keys(e.plots).map(Number).find((k) => k !== n && e.plots[k]?.[0] === trou[0] && e.plots[k]?.[1] === trou[1]);
    if (occ) e.plots[occ] = e.plots[n]; // échange
  }
  e.plots[n] = trou;
  return true;
}

/* ── Maquette ── */
export function poserPont(e: Etat): boolean {
  if (!enMain(e, 'pontAmovible') || !objetVisible(e, 'maquette')) return false;
  e.maquette.pont = true;
  e.lieu.pontAmovible = 'fixe';
  return true;
}
export function franchir(e: Etat, id: LiaisonId): boolean {
  const t = e.maquette.traces[e.maquette.visite];
  if ((id === 'CS' && !e.maquette.pont) || !autreRive(id, position(t)) || t.length >= 40) return false;
  t.push(id);
  return true;
}
/* ── Parchemin ── */
export function reunirParchemin(e: Etat): boolean {
  if (!enMain(e, 'demi1') || !enMain(e, 'demi2')) return false;
  e.lieu.demi1 = e.lieu.demi2 = 'absent';
  e.lieu.parchemin = 'main';
  consigner(e, 'parchemin');
  return true;
}
/** La victoire vient de la lecture de la lettre, jamais de la seule combinaison. */
export function lireEcrits(e: Etat): boolean {
  if (!enMain(e, 'ecrits') || !e.serrures.l_ecrits.ouverte) return false;
  e.victoire = true;
  return true;
}

/* ── Sauvegarde ── */
export const nbLang = (e: Etat) => STRIP_IDS.filter((s) => e.lieu[s] === 'main').length;
export const serialiser = (e: Etat) => JSON.stringify(e);
export function restaurer(txt: string | null): Etat | null {
  if (!txt) return null;
  try {
    const e = JSON.parse(txt) as Etat;
    if (e.version !== VERSION) return null;
    const base = nouvellePartie();
    // Tolère une sauvegarde partielle : tout champ manquant reprend sa valeur initiale.
    const r = { ...base, ...e, lieu: { ...base.lieu, ...e.lieu }, serrures: { ...base.serrures, ...e.serrures }, couvercles: { ...base.couvercles, ...e.couvercles } };
    return r;
  } catch { return null; }
}

/**
 * SOURCE UNIQUE DES DONNÉES DU JEU
 * Objets, emplacements, codes, textes, géométrie des énigmes et conditions d'accès.
 * Le moteur (src/logic), le rendu (src/gfx) et les manipulations (src/views) lisent ce fichier.
 */

/* ───────── 1. Tableau des polygones ───────── */
export type Dir = 'G' | 'D' | 'H' | 'B';
/** Grille : x vers la droite, y vers le bas. `cotes` = nombre de côtés de la figure. */
export const POLYGONES: { cotes: number; x: number; y: number }[] = [
  { cotes: 3, x: 2, y: 0 },
  { cotes: 4, x: 1, y: 0 },
  { cotes: 5, x: 1, y: 1 },
  { cotes: 6, x: 2, y: 1 },
  { cotes: 7, x: 2, y: 2 },
  { cotes: 8, x: 1, y: 2 },
  { cotes: 9, x: 0, y: 2 },
  { cotes: 12, x: 0, y: 0 },
  { cotes: 11, x: 0, y: 1 },
];
/** Flèches dessinées sur la planche : [côtés de départ, côtés d'arrivée]. */
export const FLECHES: [number, number][] = [
  [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9],
  [3, 6], [4, 12], [5, 11], [5, 8], [11, 9], [12, 11],
];
export function directionEntre(a: { x: number; y: number }, b: { x: number; y: number }): Dir {
  const dx = b.x - a.x, dy = b.y - a.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) throw new Error('cases non voisines');
  return dx === 1 ? 'D' : dx === -1 ? 'G' : dy === 1 ? 'B' : 'H';
}
export function cheminPolygones(): Dir[] {
  const out: Dir[] = [];
  for (let n = 3; ; n++) {
    const a = POLYGONES.find((p) => p.cotes === n)!, b = POLYGONES.find((p) => p.cotes === n + 1);
    if (!b) return out;
    out.push(directionEntre(a, b));
  }
}
/** Heure peinte sur la petite horloge du tableau. */
export const HORLOGE = { h: 7, m: 15 };

/* ───────── 2. Carré des plots ───────── */
export type Teinte = 'A' | 'B' | 'C' | 'D';
export interface Plot { n: number; teinte: Teinte; haut: 1 | 2 | 3 | 4 }
const P = (n: number, teinte: Teinte, haut: 1 | 2 | 3 | 4): Plot => ({ n, teinte, haut });
export const CARRE: Plot[][] = [
  [P(5, 'A', 1), P(10, 'C', 3), P(8, 'B', 2), P(11, 'D', 4)],
  [P(12, 'D', 2), P(13, 'B', 4), P(3, 'C', 1), P(6, 'A', 3)],
  [P(1, 'C', 4), P(4, 'A', 2), P(14, 'D', 3), P(15, 'B', 1)],
  [P(16, 'B', 3), P(7, 'D', 1), P(9, 'A', 4), P(2, 'C', 2)],
];
/** Emplacements vides au départ (rangée, colonne), numérotés à partir de 1. */
export const TROUS: [number, number][] = [[1, 1], [1, 3], [2, 3], [3, 4], [4, 2], [4, 3], [4, 4]];
export const TROUS_ROUGES: [number, number][] = [[4, 2], [4, 3], [4, 4]];
/** Ordre des plots dans le sachet (mélange). */
export const SACHET = [9, 8, 2, 5, 15, 3, 7];
/** Case rouge du carton de la dernière mallette. */
export const CASE_ROUGE: [number, number] = [2, 3];

/* ───────── 3. Solides ───────── */
export const SOLIDES = {
  tetra: { s: 4, a: 6, f: 4, teinte: '#e0bd86' },
  cube: { s: 8, a: 12, f: 6, teinte: '#8f5f35' },
  octa: { s: 6, a: 12, f: 8, teinte: '#b0281c' },
} as const;

/* ───────── 4. Anamorphose (unités : décimètres, repère de la feuille) ───────── */
export const ANAMORPHOSE = {
  feuille: { w: 4.0, h: 3.1 },
  cylindre: { r: 0.5, h: 1.5 },
  /** Position du pot (par rapport au centre de la feuille) pour laquelle le dessin a été calculé. */
  cible: { x: 0, z: -0.75 },
  /** Position fixe de l'œil. */
  oeil: { x: 0, y: 4.8, z: 4.15 },
  /** Fenêtre de l'image redressée, sur le plan vertical passant par l'axe. */
  image: { w: 0.72, y0: 0.08, y1: 0.94 },
  chiffres: '329',
};

/* ───────── 5. Languettes ───────── */
export type Pigment = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
export type Hachure = 'horizontal' | 'vertical' | 'diagonale' | 'contre' | 'points' | 'croix' | 'nu';
export interface Encre { texte: string; css: string; hachure: Hachure }
/** La majuscule de chaque nom est la lettre à relever. */
export const PIGMENTS: Record<Pigment, Encre> = {
  A: { texte: 'sapHir', css: '#24489c', hachure: 'horizontal' },
  B: { texte: 'rOuge', css: '#b3261c', hachure: 'vertical' },
  C: { texte: 'pouRpre', css: '#8c1050', hachure: 'croix' },
  D: { texte: 'bLanc', css: '#fbf8ef', hachure: 'nu' },
  E: { texte: 'viOlet', css: '#6d3a92', hachure: 'contre' },
  F: { texte: 'oranGe', css: '#e07b1c', hachure: 'points' },
  G: { texte: 'vErt', css: '#2f7a40', hachure: 'diagonale' },
};
/** Pigment qui ne sert qu'aux mélanges : aucune majuscule, absent des languettes. */
export const JAUNE: Encre = { texte: 'jaune', css: '#e9c12f', hachure: 'nu' };
/** Feuillet 5 : cercles voisins qui se recoupent ; MELANGES[i] remplit l'intersection des cercles i et i+1. Le blanc reste seul. */
export const CERCLES: (Pigment | 'jaune')[] = ['A', 'jaune', 'B', 'E'];
export const MELANGES: Pigment[] = ['G', 'F', 'C'];
export const CERCLE_SEUL: Pigment = 'D';
/** LANGUETTES[k] : la languette à k+1 encoches, cases de gauche à droite. Un point = case vide. */
export const LANGUETTES: string[] = ['A......', '.B.....', '..C....', '...D...', '....E..', '.....F.', '......G'];

/* ───────── 6. Pièces de bois (tangrams) — y vers le bas ───────── */
export type Pt = [number, number];
export type PieceId = 'A1' | 'A2' | 'B1' | 'B2' | 'C' | 'D' | 'P';
export interface Pose { x: number; y: number; r: 0 | 1 | 2 | 3 }
export type PlateauId = 'plat2' | 'plat6' | 'platE';
export const PIECES: Record<PieceId, { poly: Pt[]; w: number; h: number }> = {
  A1: { poly: [[0, 0], [2, 0], [2, 2]], w: 2, h: 2 },
  A2: { poly: [[0, 0], [2, 2], [0, 2]], w: 2, h: 2 },
  B1: { poly: [[0, 0], [2, 0], [2, 0.5], [0, 1.5]], w: 2, h: 1.5 },
  B2: { poly: [[0, 1], [2, 0], [2, 1.5], [0, 1.5]], w: 2, h: 1.5 },
  C: { poly: [[0, 0], [4, 0], [4, 2], [0, 2]], w: 4, h: 2 },
  D: { poly: [[0, 0], [2, 0], [2, 4], [0, 4]], w: 2, h: 4 },
  P: { poly: [[0, 0], [6, 0], [6, 2], [0, 2]], w: 6, h: 2 },
};
/** Cadres : réunion de rectangles [x, y, l, h]. */
export const PLATEAUX: Record<PlateauId, { w: number; h: number; rects: [number, number, number, number][] }> = {
  plat2: { w: 5, h: 2, rects: [[0, 0, 2, 2], [3, 0, 2, 2]] },
  plat6: { w: 6, h: 6, rects: [[0, 0, 6, 6]] },
  platE: { w: 6, h: 8, rects: [[0, 0, 6, 2], [0, 2, 2, 4], [2, 3, 2, 2], [0, 6, 6, 2]] },
};
const paire = (a: Pt, b: Pt) => ({
  A1: { x: a[0], y: a[1], r: 0 }, A2: { x: a[0], y: a[1], r: 0 },
  B1: { x: b[0], y: b[1], r: 0 }, B2: { x: b[0], y: b[1] + 0.5, r: 0 },
}) as Record<'A1' | 'A2' | 'B1' | 'B2', Pose>;
export const POSES: Record<PlateauId, Partial<Record<PieceId, Pose>>> = {
  plat2: paire([0, 0], [3, 0]),
  plat6: { ...paire([0, 0], [2, 0]), C: { x: 4, y: 0, r: 1 }, D: { x: 0, y: 2, r: 1 }, P: { x: 0, y: 4, r: 0 } },
  platE: { ...paire([0, 0], [2, 3]), C: { x: 2, y: 0, r: 0 }, D: { x: 0, y: 2, r: 0 }, P: { x: 0, y: 6, r: 0 } },
};
/** Inscriptions dessinées une fois pour toutes sur les plateaux résolus. */
export interface Marque { texte: string; cx: number; cy: number; taille: number; ecart?: number }
export const MARQUES: Record<PlateauId, { encre: string; motif: 'perles' | 'tirets' | 'double'; marge: number; textes: Marque[] }> = {
  plat2: { encre: '#1f5a3a', motif: 'perles', marge: 0.13, textes: [{ texte: '19', cx: 0.86, cy: 1.02, taille: 1.3 }, { texte: '91', cx: 4.16, cy: 1.02, taille: 1.3 }] },
  plat6: { encre: '#9a2a1c', motif: 'tirets', marge: 0.24, textes: [{ texte: '507', cx: 4.12, cy: 4, taille: 1.75 }] },
  platE: { encre: '#1f3f86', motif: 'double', marge: 0.35, textes: [{ texte: 'S', cx: 2, cy: 1, taille: 1.5 }, { texte: 'I', cx: 2, cy: 4, taille: 1.5 }, { texte: 'X', cx: 1, cy: 6, taille: 1.5 }] },
};

/* ───────── 7. Ponts de Königsberg (vue de dessus, y vers le bas) ───────── */
export type Lieu = 'V' | 'N' | 'C' | 'O' | 'S';
export type LiaisonId = 'VN' | 'VS' | 'VC' | 'CO' | 'ON' | 'NC' | 'CS';
export const LIEUX: Record<Lieu, { x: number; y: number }> = {
  C: { x: -0.1, y: 0 }, N: { x: -0.1, y: -1.18 }, S: { x: -0.1, y: 1.18 }, O: { x: -1.55, y: 0 }, V: { x: 1.62, y: 0 },
};
export const LIAISONS: Record<LiaisonId, { a: Lieu; b: Lieu; type: 'ferry' | 'pont'; prix: number; amovible?: boolean }> = {
  VN: { a: 'V', b: 'N', type: 'ferry', prix: 10 },
  VS: { a: 'V', b: 'S', type: 'ferry', prix: 13 },
  VC: { a: 'V', b: 'C', type: 'pont', prix: 2 },
  CO: { a: 'C', b: 'O', type: 'pont', prix: 5 },
  ON: { a: 'O', b: 'N', type: 'pont', prix: 7 },
  NC: { a: 'N', b: 'C', type: 'pont', prix: 3 },
  CS: { a: 'C', b: 'S', type: 'pont', prix: 2, amovible: true },
};
export const DEPART: Lieu = 'V';

/** Correspondances fixes du cylindre de cuir. */
export const CYLINDRE: { symbole: string; date: string }[] = [
  { symbole: 'Σ', date: '2 juin' },
  { symbole: 'φ', date: '31 août' },
  { symbole: '√', date: '14 juin' },
  { symbole: 'Ω', date: '28 juin' },
  { symbole: 'etoile8', date: '5 septembre' },
  { symbole: '∞', date: '9 juillet' },
  { symbole: 'Δ', date: '19 septembre' },
  { symbole: 'π', date: '23 juillet' },
  { symbole: 'ζ', date: '16 août' },
  { symbole: '∂', date: '11 août' },
  { symbole: '∫', date: '7 octobre' },
  { symbole: 'γ', date: '3 mai' },
];
export const JOURNAL: { date: string; texte: string }[] = [
  { date: '2 juin', texte: 'Pluie sur le port. Rien calculé de bon avant midi.' },
  { date: '14 juin', texte: 'Acheté du papier et deux plumes au marché. L’encre était trop claire.' },
  { date: '9 juillet', texte: 'Un batelier m’a demandé à quoi servent les mathématiques. J’ai compté ses rames.' },
  { date: '23 juillet', texte: 'Je suis parti de la ville. J’ai pris chaque ferry et franchi chaque pont au moins une fois, au moindre coût. Peu m’importait où finir ma promenade.' },
  { date: '11 août', texte: 'Mesuré l’ombre du clocher. Il est plus petit qu’on ne le dit.' },
  { date: '31 août', texte: 'On a posé un nouveau pont aujourd’hui. Depuis la ville, j’ai refait ma promenade en empruntant tous les ponts et les deux ferries au moins une fois. J’ai encore cherché à dépenser le moins possible, sans obligation de rentrer.' },
  { date: '5 septembre', texte: 'Les ferries sont en panne. Parti de la ville, j’ai franchi tous les ponts, chacun une seule fois. En prenant de la hauteur, on voit mieux.' },
  { date: '19 septembre', texte: 'Brume jusqu’au soir. On ne voyait plus l’autre rive.' },
];

/* ───────── 8. Triangle, parchemin et Énéide ───────── */
export const PAGE_42 = `Sur les flots, Énée aperçoit enfin
la terre que les dieux lui ont promise.
Le soir vient et le vent faiblit.
Au loin, une flamme danse encore.
Il pense aux tours de Troie en feu,
à son père, aux ombres du rivage.
Il tient son fils près de lui.
Les étoiles brillent sur la mer.
Au matin il saura où jeter l’ancre.
Et c’est là que renaîtra sa patrie.`.normalize('NFC');
export const PLAQUE = { page: 42, lignes: 10, colonneAxe: 19 };
/** Colonne du texte visée par la case j de la ligne n. */
export const colonne = (n: number, j: number) => PLAQUE.colonneAxe + 2 * j - n;
export type Coord = [n: number, v: number, i: number];
export const PARCHEMIN: Coord[][] = [
  [[9, 9, 1], [5, 1, 2], [8, 8, 1], [8, 28, 2], [4, 1, 2], [3, 3, 1]],
  [[1, 1, 2], [7, 35, 1]],
  [[9, 126, 1], [9, 36, 1], [4, 1, 1], [6, 1, 1]],
];
export const ENEIDE: { page: number; texte: string }[] = [
  { page: 39, texte: `Trois jours durant le ciel fut noir,
et nul ne vit monter le soleil.
Les rames se taisaient dans l’ombre.
Un vieux pilote nommait les astres
qu’il ne pouvait plus reconnaître.
Alors le vent changea de visage,
et la mer se coucha comme un chien.
On partagea le pain et le sel.
Quelqu’un chanta le nom des absents.
Puis chacun reprit sa place.` },
  { page: 40, texte: `La reine écoute, le front penché,
le récit des murs et des flammes.
Une lampe brûle entre eux deux.
Il dit le cheval et la nuit,
les portes ouvertes trop tôt,
la main de son père sur la sienne.
Elle ne demande rien de plus.
Dehors, la ville encore neuve
sonne du marteau des maçons.
L’aube les trouve sans sommeil.` },
  { page: 41, texte: `Il faut partir, disent les dieux,
et les dieux parlent à voix basse.
Les voiles montent avant le jour.
Sur la rive, une femme regarde
sans un geste et sans un appel.
La fumée se lève derrière eux.
Personne n’ose en dire la cause.
Le sillage se referme bientôt.
Il ne reste que l’eau et l’heure,
et le long travail des rameurs.` },
  { page: 42, texte: PAGE_42 },
  { page: 43, texte: `Ils tirent les nefs sur le sable
et baisent la terre étrangère.
Un fleuve blond coule entre les bois.
Des oiseaux tournent sur son lit.
L’enfant rit de voir ses compagnons
manger la table avec le repas.
Son père pâlit, puis se souvient :
le présage était donc celui-là.
On verse le vin dans la poussière.
La nuit vient, douce, sans menace.` },
  { page: 44, texte: `Le roi des lieux connaît leur nom.
Un songe le lui avait appris.
Il offre des chevaux et du blé,
et la moitié de son silence.
Mais d’autres aiguisent le fer
au fond des fermes et des vallées.
Rien n’est jamais donné deux fois.
Le héros compte ses vaisseaux,
puis il regarde vers les collines
où fument quelques toits de chaume.` },
  { page: 45, texte: `Sa mère lui porte un bouclier
où sont gravés des jours futurs.
Il admire et ne comprend pas
ces rois, ces murs, ces triomphes.
Il charge pourtant sur l’épaule
la gloire de fils qu’il ignore.
Le bronze est lourd et le matin clair.
En bas, les feux s’éteignent un à un.
La route descend vers la plaine.
Il n’a plus peur de la suivre.` },
].map((p) => ({ ...p, texte: p.texte.normalize('NFC') }));

/* ───────── 9. Serrures ───────── */
export type LockId = 'l_dir' | 'l_plots' | 'l_reflet' | 'l_solides' | 'l_coffre' | 'l_heure' | 'l_carres' | 'l_livre' | 'l_ponts' | 'l_bocal' | 'l_bois' | 'l_finale' | 'l_ecrits';
export type LockDef =
  | { type: 'levier'; code: Dir[] }
  | { type: 'molettes'; code: string; gravures?: ('ferry' | 'pont')[]; /** couleur de chaque molette */ teintes?: string[] }
  | { type: 'cle'; cle: ItemId };
export const SERRURES: Record<LockId, LockDef> = {
  l_dir: { type: 'levier', code: cheminPolygones() },
  l_plots: { type: 'molettes', code: '792' },
  l_reflet: { type: 'molettes', code: '329' },
  l_solides: { type: 'molettes', code: '222', teintes: [SOLIDES.tetra.teinte, SOLIDES.cube.teinte, SOLIDES.octa.teinte] },
  l_coffre: { type: 'cle', cle: 'cle1' },
  l_heure: { type: 'molettes', code: '715' },
  l_carres: { type: 'molettes', code: '1991' },
  l_livre: { type: 'molettes', code: '507' },
  l_ponts: { type: 'cle', cle: 'cle2' },
  l_bocal: { type: 'molettes', code: '2320', gravures: ['ferry', 'ferry', 'pont', 'pont'] },
  l_bois: { type: 'molettes', code: '2319', gravures: ['ferry', 'ferry', 'pont', 'pont'] },
  l_finale: { type: 'molettes', code: '419' },
  l_ecrits: { type: 'molettes', code: '634' },
};

/* ───────── 10. Contenants et objets ───────── */
export type BoxId = 'classeur' | 'tiroir' | 'mallette' | 'boxPlots' | 'boxDouble' | 'coffre' | 'boxHeure' | 'boxCarres' | 'livre' | 'ponts' | 'bocal' | 'boxBois' | 'finale' | 'boxEcrits';
export type StripId = 's1' | 's2' | 's3' | 's4' | 's5' | 's6' | 's7';
export type ItemId =
  | StripId | PieceId | 'lettre' | 'page1' | 'billet' | 'page9' | 'patrons' | 'carre' | 'sachet' | 'tetra' | 'cube' | 'octa'
  | 'boxPlots' | 'boxDouble' | 'anamorphose' | 'cle1' | 'cle2' | 'f56' | 'boxHeure' | 'boxCarres' | 'livre' | PlateauId
  | 'demi1' | 'demi2' | 'parchemin' | 'pascal' | 'maquette' | 'cylindre' | 'jetonPi' | 'jetonPhi' | 'jetonEtoile' | 'page7' | 'bocal' | 'boxBois'
  | 'pontAmovible' | 'verre' | 'f34' | 'carton' | 'boxEcrits' | 'ecrits' | 'eneide';
export type SpotId = 'livres' | 'compas' | 'manteau' | 'rayon';

export interface BoxDef { nom: string; lieu: 'piece' | 'objet'; serrures: LockId[]; ouvert?: boolean; contenu: ItemId[] }
export const CONTENANTS: Record<BoxId, BoxDef> = {
  classeur: { nom: 'Classeur de cuir', lieu: 'piece', serrures: [], ouvert: true, contenu: ['lettre', 'page1'] },
  tiroir: { nom: 'Tiroir du secrétaire', lieu: 'piece', serrures: [], contenu: ['s3'] },
  mallette: { nom: 'Mallette à ferrures', lieu: 'piece', serrures: ['l_dir'], contenu: ['billet', 'page9', 'patrons', 'carre', 'sachet', 'tetra', 'cube', 'octa', 'boxPlots', 'boxDouble'] },
  boxPlots: { nom: 'Coffret de noyer', lieu: 'objet', serrures: ['l_plots'], contenu: ['anamorphose'] },
  boxDouble: { nom: 'Coffret à deux cadenas', lieu: 'objet', serrures: ['l_reflet', 'l_solides'], contenu: ['cle1'] },
  coffre: { nom: 'Grand coffre', lieu: 'piece', serrures: ['l_coffre'], contenu: ['cle2', 'f56', 's2', 's5', 's7', 'boxHeure'] },
  boxHeure: { nom: 'Boîte de merisier', lieu: 'objet', serrures: ['l_heure'], contenu: ['A1', 'A2', 'B1', 'B2', 'plat2', 'boxCarres'] },
  boxCarres: { nom: 'Boîte à quatre molettes', lieu: 'objet', serrures: ['l_carres'], contenu: ['C', 'D', 'P', 'plat6', 'livre'] },
  livre: { nom: 'Livre à fermoir', lieu: 'objet', serrures: ['l_livre'], contenu: ['demi1', 'pascal'] },
  ponts: { nom: 'Mallette de voyage', lieu: 'piece', serrures: ['l_ponts'], contenu: ['maquette', 'cylindre', 'jetonPi', 'page7', 'bocal', 'boxBois'] },
  bocal: { nom: 'Bocal d’apothicaire', lieu: 'objet', serrures: ['l_bocal'], contenu: ['jetonPhi', 'pontAmovible'] },
  boxBois: { nom: 'Boîte en bois', lieu: 'objet', serrures: ['l_bois'], contenu: ['demi2', 'verre', 'f34'] },
  finale: { nom: 'Mallette noire', lieu: 'piece', serrures: ['l_finale'], contenu: ['platE', 'carton', 'jetonEtoile', 'boxEcrits'] },
  boxEcrits: { nom: 'Boîte scellée', lieu: 'objet', serrures: ['l_ecrits'], contenu: ['ecrits'] },
};
/** Objets posés dans la pièce dès le début, hors contenants. */
export const POSES_PIECE: Partial<Record<ItemId, SpotId>> = { s6: 'livres', s1: 'compas', s4: 'manteau', eneide: 'rayon' };

export type Genre = 'document' | 'boite' | 'objet';
/** Noms publics : volontairement neutres. */
export const OBJETS: Record<ItemId, { nom: string; genre: Genre; groupe?: string }> = {
  lettre: { nom: 'Lettre de famille', genre: 'document' },
  page1: { nom: 'Feuillet 1', genre: 'document' },
  billet: { nom: 'Billet plié', genre: 'document' },
  page9: { nom: 'Feuillet 9', genre: 'document' },
  patrons: { nom: 'Patrons de papier', genre: 'document' },
  anamorphose: { nom: 'Grande feuille dessinée', genre: 'document' },
  f56: { nom: 'Feuillet 5 / 6', genre: 'document' },
  page7: { nom: 'Feuillet 7', genre: 'document' },
  f34: { nom: 'Feuillet 3 / 4', genre: 'document' },
  pascal: { nom: 'Triangle de nombres', genre: 'document' },
  parchemin: { nom: 'Parchemin réuni', genre: 'document' },
  eneide: { nom: 'L’Énéide', genre: 'document' },
  carton: { nom: 'Carton à seize cases', genre: 'document' },
  ecrits: { nom: 'Écrits scellés', genre: 'document' },
  carre: { nom: 'Plateau percé', genre: 'objet' },
  sachet: { nom: 'Sachet de plots', genre: 'objet' },
  tetra: { nom: 'Solide clair', genre: 'objet' },
  cube: { nom: 'Solide brun', genre: 'objet' },
  octa: { nom: 'Solide rouge', genre: 'objet' },
  boxPlots: { nom: 'Coffret de noyer', genre: 'boite' },
  boxDouble: { nom: 'Coffret à deux cadenas', genre: 'boite' },
  boxHeure: { nom: 'Boîte de merisier', genre: 'boite' },
  boxCarres: { nom: 'Boîte à quatre molettes', genre: 'boite' },
  livre: { nom: 'Livre à fermoir', genre: 'boite' },
  bocal: { nom: 'Bocal d’apothicaire', genre: 'boite' },
  boxBois: { nom: 'Boîte en bois', genre: 'boite' },
  boxEcrits: { nom: 'Boîte scellée', genre: 'boite' },
  cle1: { nom: 'Clé de fer', genre: 'objet' },
  cle2: { nom: 'Clé de laiton', genre: 'objet' },
  s1: { nom: 'Languettes colorées', genre: 'objet', groupe: 'languettes' },
  s2: { nom: 'Languettes colorées', genre: 'objet', groupe: 'languettes' },
  s3: { nom: 'Languettes colorées', genre: 'objet', groupe: 'languettes' },
  s4: { nom: 'Languettes colorées', genre: 'objet', groupe: 'languettes' },
  s5: { nom: 'Languettes colorées', genre: 'objet', groupe: 'languettes' },
  s6: { nom: 'Languettes colorées', genre: 'objet', groupe: 'languettes' },
  s7: { nom: 'Languettes colorées', genre: 'objet', groupe: 'languettes' },
  A1: { nom: 'Pièces de bois', genre: 'objet', groupe: 'pieces' },
  A2: { nom: 'Pièces de bois', genre: 'objet', groupe: 'pieces' },
  B1: { nom: 'Pièces de bois', genre: 'objet', groupe: 'pieces' },
  B2: { nom: 'Pièces de bois', genre: 'objet', groupe: 'pieces' },
  C: { nom: 'Pièces de bois', genre: 'objet', groupe: 'pieces' },
  D: { nom: 'Pièces de bois', genre: 'objet', groupe: 'pieces' },
  P: { nom: 'Pièces de bois', genre: 'objet', groupe: 'pieces' },
  plat2: { nom: 'Plateau à deux cadres', genre: 'objet' },
  plat6: { nom: 'Plateau à grand cadre', genre: 'objet' },
  platE: { nom: 'Cadre découpé', genre: 'objet' },
  demi1: { nom: 'Parchemin déchiré', genre: 'objet', groupe: 'demis' },
  demi2: { nom: 'Parchemin déchiré', genre: 'objet', groupe: 'demis' },
  maquette: { nom: 'Maquette de ville', genre: 'objet' },
  cylindre: { nom: 'Cylindre gainé de cuir', genre: 'objet' },
  jetonPi: { nom: 'Jeton gravé', genre: 'objet' },
  jetonPhi: { nom: 'Second jeton gravé', genre: 'objet' },
  jetonEtoile: { nom: 'Troisième jeton gravé', genre: 'objet' },
  pontAmovible: { nom: 'Petit pont rouge', genre: 'objet' },
  verre: { nom: 'Plaque de verre', genre: 'objet' },
};

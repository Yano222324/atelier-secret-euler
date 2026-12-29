import type { Etat } from '../logic/partie';
import { boiteAccessible, contenu, enMain, verrouillee } from '../logic/partie';
/** Indices facultatifs : une observation, puis une suggestion de geste. Jamais la réponse. */
export const INDICES: Record<string, [string, string]> = {
  depart: ['Le classeur ouvert, à droite du sous-main, n’est pas là par hasard.', 'Lis les deux feuilles qu’il contient avant de toucher au reste.'],
  tableau: ['Toutes les flèches de la planche ne se valent pas. Le feuillet 1 dit laquelle suivre.', 'Compte les côtés à chaque embranchement, et garde en tête la direction de chaque pas.'],
  levier: ['Ce cadenas n’a pas de chiffres. Il ne connaît que quatre directions, et l’ordre compte.', 'Refais avec le levier le même chemin que tes yeux sur la planche murale.'],
  mallette: ['Deux recherches peuvent avancer en même temps : l’une avec des plots, l’autre avec des solides.', 'Prends tout ce que contient la mallette, puis examine le plateau percé.'],
  carre: ['Regarde les plots de côté : ils n’ont pas tous la même taille.', 'Cherche une rangée où il ne manque qu’un plot. Sa teinte et sa taille se déduisent des trois autres. Les deux diagonales suivent la même règle.'],
  solides: ['Le feuillet 9 propose un petit calcul, le même pour chaque solide.', 'Marque les sommets, puis les arêtes, puis les faces. Trois solides donnent trois chiffres. Les molettes du cadenas ont la couleur du bois de chacun.'],
  pot: ['Le pot de fleurs du secrétaire brille comme un miroir. Une feuille aux traits trop étirés lui irait bien.', 'Glisse la feuille sous le pot, puis déplace le pot jusqu’à ce que l’arbre se redresse.'],
  coffre: ['Une serrure à clé, une clé trouvée dans un coffret : voilà deux objets faits l’un pour l’autre.', 'Sélectionne la clé dans l’inventaire, puis touche la serrure.'],
  languettes: ['Sept languettes portent le même emblème que le feuillet 5. Leur bord gauche n’est pas identique.', 'Range-les selon leurs encoches, puis suis le trait oblique. Cherche chaque couleur parmi les cercles et leurs croisements : son nom porte une lettre particulière.'],
  languettesManquent: ['Il doit exister sept languettes. Toutes ne sont pas dans des coffres.', 'Fouille les abords du secrétaire, des livres, du grand compas et de la cheminée.'],
  heure: ['Le mot formé par les languettes désigne une chose que tu as déjà eue sous les yeux.', 'Retourne regarder les murs de l’atelier, plus attentivement cette fois.'],
  tangram: ['Le filet peint sur les morceaux doit prolonger celui du cadre, sans se rompre.', 'Fais pivoter les pièces. Si une figure est remplie mais illisible, défais-la et échange les morceaux.'],
  livre: ['Ce livre ne s’ouvre pas comme les autres. Le grand cadre peut accueillir toutes les pièces à la fois.', 'Reprends les pièces déjà utilisées, puis assemble les sept.'],
  ponts: ['Le jeton, le cylindre et le journal parlent du même jour.', 'Tourne le cylindre jusqu’au signe du jeton, lis la date, puis cherche-la dans le journal.'],
  maquette: ['Sur les serrures, un bateau surmonte deux molettes et un pont les deux autres.', 'Essaie plusieurs promenades, puis additionne séparément les ferries et les ponts. Repasser quelque part est permis.'],
  nouveauPont: ['Une entrée du journal parle d’un pont tout neuf, et la maquette a deux encoches vides.', 'Pose le petit pont rouge entre ses encoches, puis cherche la date du second jeton.'],
  parchemin: ['Une déchirure a toujours deux bords.', 'Rapproche les deux moitiés du parchemin jusqu’à ce que les lignes se rejoignent.'],
  eneide: ['Le verre a autant de cercles que le triangle a de nombres. Il porte aussi un numéro.', 'Ouvre l’Énéide à cette page, pose le verre équerres contre équerres, et repère chaque nombre du parchemin par sa place dans le triangle.'],
  finale: ['Rien de neuf ici : ce sont tes anciennes trouvailles qu’il faut regarder autrement.', 'Reprends les pièces de bois, le plateau aux plots et la maquette.'],
  derniere: ['Tu as trois chiffres. Le billet de la première mallette parle d’ordre.', 'Où as-tu trouvé chaque feuillet portant l’un de ces nombres, et lequel est arrivé le premier ?'],
  lecture: ['Prends ton temps.', 'Tu peux zoomer, retourner la feuille et l’épingler à gauche pour la garder sous les yeux.'],
};
/** Contexte de la vue d'ensemble : la piste encore ouverte la plus ancienne. */
export function contexteSalle(e: Etat): string {
  if (!e.decouverte.includes('page1')) return 'depart';
  if (verrouillee(e, 'mallette')) return 'tableau'; if (!enMain(e, 'carre')) return 'mallette';
  if (!e.serrures.l_plots.ouverte) return 'carre'; if (!e.serrures.l_reflet.ouverte) return 'pot'; if (!e.serrures.l_solides.ouverte) return 'solides';
  if (verrouillee(e, 'coffre') || (!e.couvercles.coffre && contenu(e, 'coffre').length)) return 'coffre';
  const A = pisteA(e), B = pisteB(e); if (A) return A; if (B) return B;
  if (e.lieu.parchemin === 'absent') return 'parchemin'; if (verrouillee(e, 'finale')) return 'eneide'; if (!e.couvercles.finale) return 'finale'; return e.serrures.l_ecrits.ouverte ? 'lecture' : 'finale';
}
export const nbLanguettes = (e: Etat) => (['s1', 's2', 's3', 's4', 's5', 's6', 's7'] as const).filter((s) => enMain(e, s)).length;
function pisteA(e: Etat) { if (!e.serrures.l_heure.ouverte) return nbLanguettes(e) < 7 ? 'languettesManquent' : e.languettes.every(Boolean) ? 'heure' : 'languettes'; if (!e.serrures.l_carres.ouverte) return 'tangram'; if (!e.serrures.l_livre.ouverte) return 'livre'; return null; }
function pisteB(e: Etat) { if (verrouillee(e, 'ponts') || !boiteAccessible(e, 'boxBois')) return 'coffre'; if (!e.serrures.l_bocal.ouverte) return 'ponts'; if (!e.maquette.pont) return 'nouveauPont'; if (!e.serrures.l_bois.ouverte) return 'maquette'; return null; }

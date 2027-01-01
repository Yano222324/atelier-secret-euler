import type { Etat } from '../logic/partie';
import { boiteAccessible, contenu, enMain, verrouillee } from '../logic/partie';
/** Indices facultatifs : une observation, une suggestion de geste, puis la méthode. Jamais la réponse. */
export const INDICES: Record<string, [string, string, string?]> = {
  depart: ['Le classeur ouvert, à droite du sous-main, n’est pas là par hasard.', 'Lis les deux feuilles qu’il contient avant de toucher au reste.',
    'Touche le classeur sur la table, puis « Prendre les feuilles ». Le feuillet 1 parle d’une planche : elle est accrochée au mur. Touche-la pour l’examiner de près.'],
  tableau: ['Toutes les flèches de la planche ne se valent pas. Le feuillet 1 dit laquelle suivre.', 'Compte les côtés à chaque embranchement, et garde en tête la direction de chaque pas.',
    'Pars du triangle. Parmi les figures reliées par une flèche, choisis celle qui a exactement un côté de plus et note si tu vas à gauche, à droite, en haut ou en bas. Recommence depuis cette figure tant qu’il en existe une. Reproduis toute la suite sur le levier de la mallette, puis touche « Ouvrir ».'],
  levier: ['Ce cadenas n’a pas de chiffres. Il ne connaît que quatre directions, et l’ordre compte.', 'Refais avec le levier le même chemin que tes yeux sur la planche murale.',
    'Commence au triangle de la planche murale. Pour chaque flèche qui mène à un côté de plus, pousse le levier une fois dans la même direction. Si tu te trompes, touche « Remettre à zéro » et refais tout le chemin avant d’ouvrir.'],
  mallette: ['Deux recherches peuvent avancer en même temps : l’une avec des plots, l’autre avec des solides.', 'Prends tout ce que contient la mallette, puis examine le plateau percé.',
    'Complète le plateau percé : il donne le code du coffret de noyer, et ce coffret contient de quoi s’occuper du pot de fleurs. De ton côté, étudie les trois solides avec le feuillet 9. Ces deux pistes servent ensuite pour le coffret à deux cadenas.'],
  carre: ['Regarde les plots de côté : ils n’ont pas tous la même taille.', 'Cherche une rangée où il ne manque qu’un plot. Sa teinte et sa taille se déduisent des trois autres. Les deux diagonales suivent la même règle.',
    'Chaque teinte et chaque taille apparaît une seule fois par rangée, par colonne et sur chacune des deux diagonales. Remplis la rangée où il ne manque qu’un plot, puis les autres de proche en proche. Quand tout est rempli, lis de gauche à droite les numéros des trois trous rouges : ils ouvrent le coffret de noyer.'],
  solides: ['Le feuillet 9 propose un petit calcul, le même pour chaque solide.', 'Marque les sommets, puis les arêtes, puis les faces. Trois solides donnent trois chiffres. Les molettes du cadenas ont la couleur du bois de chacun.',
    'Pour chaque solide, prends le nombre de sommets, retire le nombre d’arêtes, puis ajoute le nombre de faces. Mets chaque résultat sur la molette qui a la couleur de ce solide.'],
  pot: ['Le pot de fleurs du secrétaire brille comme un miroir. Une feuille aux traits trop étirés lui irait bien.', 'Glisse la feuille sous le pot, puis déplace le pot jusqu’à ce que l’arbre se redresse.',
    'Une fois la feuille sous le pot, pousse le pot vers le haut de la feuille, au milieu de sa largeur, jusqu’à voir dans le reflet un arbre bien droit. Lis les trois chiffres du reflet et mets-les sur le cadenas sans couleurs du coffret à deux cadenas.'],
  coffre: ['Une serrure à clé, une clé trouvée dans un coffret : voilà deux objets faits l’un pour l’autre.', 'Sélectionne la clé dans l’inventaire, puis touche la serrure.',
    'La clé de fer ouvre le grand coffre. La clé de laiton, rangée dans ce coffre, ouvre la mallette de voyage. Touche la clé dans l’inventaire, puis la serrure, et soulève le couvercle.'],
  languettes: ['Sept languettes portent le même emblème que le feuillet 5. Leur bord gauche n’est pas identique.', 'Range-les selon leurs encoches, puis suis le trait oblique. Cherche chaque couleur parmi les cercles et leurs croisements : son nom porte une lettre particulière.',
    'Place les languettes sur le feuillet 5 de haut en bas, d’une encoche à sept. Pour chacune, retrouve la couleur de sa case peinte dans les cercles : une intersection porte le nom du mélange. Garde seulement la lettre majuscule de ce nom. Lues de haut en bas, les sept lettres forment un mot.'],
  languettesManquent: ['Il doit exister sept languettes. Toutes ne sont pas dans des coffres.', 'Fouille les abords du secrétaire, des livres, du grand compas et de la cheminée.',
    'Cherche dans le tiroir du secrétaire, entre les livres de la bibliothèque, derrière le grand compas et sur le manteau de la cheminée. Les trois autres sont dans le grand coffre.'],
  heure: ['Le mot formé par les languettes désigne une chose que tu as déjà eue sous les yeux.', 'Retourne regarder les murs de l’atelier, plus attentivement cette fois.',
    'L’objet désigné par ce mot est peint sur la planche des polygones. Lis ce qu’indiquent ses aiguilles, la petite puis la grande. Mets l’heure sur la première molette de la boîte de merisier et les minutes sur les deux autres.'],
  tangram: ['Le filet peint sur les morceaux doit prolonger celui du cadre, sans se rompre.', 'Fais pivoter les pièces. Si une figure est remplie mais illisible, défais-la et échange les morceaux.',
    'Les deux triangles forment ensemble un carré, les deux pièces au bord oblique forment l’autre. Si le filet ou les nombres ne se raccordent pas, échange les deux carrés ou retourne leurs morceaux. Lis ensuite les deux nombres à la suite, de gauche à droite, pour la boîte à quatre molettes.'],
  livre: ['Ce livre ne s’ouvre pas comme les autres. Le grand cadre peut accueillir toutes les pièces à la fois.', 'Reprends les pièces déjà utilisées, puis assemble les sept.',
    'Couche la plus longue planche tout en bas du cadre. Mets une planche moyenne debout en haut à droite, et l’autre couchée juste au-dessus de la longue. Les deux carrés du premier plateau vont côte à côte en haut à gauche. Le nombre qui apparaît ouvre le livre à fermoir.'],
  ponts: ['Le jeton, le cylindre et le journal parlent du même jour.', 'Tourne le cylindre jusqu’au signe du jeton, lis la date, puis cherche-la dans le journal.',
    'Amène dans la fenêtre du cylindre le signe gravé sur le jeton : une date apparaît à côté. Lis cette date dans le feuillet 7, elle donne les règles de la promenade. Refais-la sur la maquette en partant de la ville, puis compte les ferries et les ponts séparément.'],
  maquette: ['Sur les serrures, un bateau surmonte deux molettes et un pont les deux autres.', 'Essaie plusieurs promenades, puis additionne séparément les ferries et les ponts. Repasser quelque part est permis.',
    'Il faut passer partout au moins une fois. Certains lieux ont un nombre impair de passages, ce qui oblige à en refaire un : choisis le moins cher. Additionne les prix des ferries, puis ceux des ponts, en comptant chaque passage. Le total des ferries va sous le bateau, celui des ponts sous le pont. Le premier jeton sert au bocal, le second à la boîte en bois.'],
  nouveauPont: ['Une entrée du journal parle d’un pont tout neuf, et la maquette a deux encoches vides.', 'Pose le petit pont rouge entre ses encoches, puis cherche la date du second jeton.',
    'Prends le petit pont rouge, rangé dans le bocal, puis touche les deux encoches vides de la maquette. Cherche ensuite la date du second jeton avec le cylindre et lis-la dans le journal. Refais une promenade la moins chère possible, pont rouge compris : les deux totaux ouvrent la boîte en bois.'],
  parchemin: ['Une déchirure a toujours deux bords.', 'Rapproche les deux moitiés du parchemin jusqu’à ce que les lignes se rejoignent.',
    'Ouvre « Parchemin déchiré » dans l’inventaire. Fais glisser un morceau contre l’autre, ou touche l’un puis l’autre : ils se recollent dès que les bords se touchent.'],
  eneide: ['Le verre a autant de cercles que le triangle a de nombres. Il porte aussi un numéro.', 'Ouvre l’Énéide à cette page, pose le verre équerres contre équerres, et repère chaque nombre du parchemin par sa place dans le triangle.',
    'Dans chaque nombre du parchemin, la première indication est la ligne du triangle, en comptant à partir de zéro. Viennent ensuite la valeur, puis un petit chiffre qui dit laquelle prendre depuis la gauche. La même place, sur le verre, montre une lettre de la page. Les lettres forment trois nombres écrits en toutes lettres, pour la mallette noire.'],
  finale: ['Rien de neuf ici : ce sont tes anciennes trouvailles qu’il faut regarder autrement.', 'Reprends les pièces de bois, le plateau aux plots et la maquette.',
    'Il te faut trois chiffres. Assemble les sept pièces dans le cadre découpé et lis les lettres bleues de haut en bas. Repère la case rouge du carton, puis regarde le numéro au même endroit du plateau percé. Enfin, cherche la date du troisième jeton, fais cette promenade et regarde son tracé du dessus. Le billet plié dit dans quel ordre les ranger.'],
  derniere: ['Tu as trois chiffres. Le billet de la première mallette parle d’ordre.', 'Où as-tu trouvé chaque feuillet portant l’un de ces nombres, et lequel est arrivé le premier ?',
    'Chacun de tes trois chiffres est aussi le numéro d’un feuillet. L’onglet « Documents » garde tes papiers dans l’ordre où tu les as trouvés : range les chiffres de la même façon. Quand deux feuillets sont les deux faces d’une même feuille, garde le plus petit numéro en premier.'],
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

# Guide du médiateur — SOLUTIONS

À garder à part du jeu. Aux joueurs, ne transmettre que `jeu/index.html`, avec `LISEZMOI.md` si besoin.

## Parcours

| Étape | Ce qu’il faut faire | Réponse |
|---|---|---|
| Tableau des polygones | Suivre les flèches vers la figure ayant un côté de plus | gauche, bas, droite, bas, gauche, gauche |
| Plateau percé | Une fois chaque teinte et chaque taille par rangée, par colonne et sur les deux diagonales ; lire les trois trous rouges | 792 |
| Pot réfléchissant | Glisser la grande feuille sous le pot, le reculer vers le haut de la feuille | 329 |
| Trois solides | S − A + F pour chacun. Chaque molette a la couleur de son solide | 222 |
| Coffret à deux cadenas | 329 et 222, dans n’importe quel ordre | clé du grand coffre |
| Grand coffre | Clé de fer. Contient la clé de la mallette des ponts | |

Les deux branches sont ensuite libres.

**Branche A**

| Étape | Ce qu’il faut faire | Réponse |
|---|---|---|
| Sept languettes | Tiroir du secrétaire, entre deux livres, derrière le grand compas, manteau de la cheminée, et trois dans le grand coffre. Les ranger par nombre d’encoches et suivre la diagonale | HORLOGE |
| Horloge du tableau | Lire 7 h 15 | 715 |
| Plateau à deux cadres | Quatre pièces | 19 et 91 : 1991 |
| Plateau à grand cadre | Sept pièces | 507 |

**Branche B**

| Étape | Ce qu’il faut faire | Réponse |
|---|---|---|
| Jeton π | 23 juillet. Ferries 23, ponts 20 (par exemple V-N-O-C-N-C-V-S) | 2320 |
| Jeton φ | Poser le pont entre C et S. 31 août. Ferries 23, ponts 19 (par exemple V-N-O-C-V-S-C-N) | 2319 |

**Réunion et fin**

| Étape | Ce qu’il faut faire | Réponse |
|---|---|---|
| Parchemin, triangle, verre | Verre sur la page 42 de l’Énéide | QUATRE, UN, NEUF : 419 |
| Cadre en E | Sept pièces, lettres bleues de haut en bas | SIX : 6 |
| Carton à case rouge | Rangée 2, colonne 3 du plateau percé | 3 |
| Troisième jeton | 5 septembre. Promenade sans ferry, V-C-O-N-C-S, vue du dessus | 4 |
| Dernière boîte | Ordre de découverte : le 6 (feuillet 5/6) avant 3 et 4 (feuillet 3/4) | 634 (643 reste fermé) |

La victoire vient de la lecture de la lettre, après avoir brisé le sceau.

Les indices du jeu (« Indice ») ont trois niveaux : une observation, un geste, puis la méthode presque complète. Ils ne donnent jamais un code ni un mot à trouver.

« Progression » montre les serrures ouvertes et fermées. Seules les boîtes déjà vues y sont nommées.

L’introduction se joue à chaque nouvelle partie. « Passer l’introduction » ou Échap fait gagner du temps entre deux groupes. La clé de l’entrée n’est pas un objet du jeu.

## Choix adaptables, dans `src/data.ts` sauf mention contraire

| Pour changer | Modifier |
|---|---|
| Figures, flèches, heure de l’horloge | `POLYGONES`, `FLECHES`, `HORLOGE` |
| Carré des plots, trous, case rouge | `CARRE`, `TROUS`, `TROUS_ROUGES`, `CASE_ROUGE` |
| Pigments et noms, languettes | `PIGMENTS`, `CERCLES`, `MELANGES`, `LANGUETTES` |
| Découpe, solutions et marques du bois | `PIECES`, `PLATEAUX`, `POSES`, `MARQUES` |
| Position des îles, prix, journal, dates | `LIEUX`, `LIAISONS`, `JOURNAL`, `CYLINDRE` |
| Page de l’Énéide et coordonnées | `PAGE_42`, `ENEIDE`, `PARCHEMIN` |
| Textes des indices | `INDICES`, dans `src/ui/indices.ts` |
| Codes et contenu des boîtes | `SERRURES`, `CONTENANTS` |

Après chaque changement : `npm test`, puis `npm run build`. Les tests signalent un carré à plusieurs solutions, un pavage faux, un minimum de pont modifié ou une page qui ne donne plus les bons mots.

## Remplacer un document par un fac-similé

Chaque document est une fonction de `src/gfx/docs.ts` qui rend une image (`page1`, `page5`, `lettre`, etc.), déclarée dans la table `DOCS`. Pour utiliser un scan, dessiner l’image à la place dans cette fonction, aux mêmes proportions. Le feuillet 3D, la vignette et le lecteur suivront.

- **Feuillet 5** : garder la position des sept emplacements, définie par `P5`.
- **Énéide** : garder le tracé caractère par caractère, dont dépend l’alignement du verre.
- **Arbre du pot** : modifier `arbre()`. La déformation est recalculée automatiquement.

## Points à valider sur place

- Les pages 4 et 5 du manuel n’ont pas été fournies. La maquette des ponts, elle, a été validée.
- Le portrait d’Euler est un dessin original, sans prétention de ressemblance.
- Les textes du carnet, du journal, de l’Énéide et des lettres sont des adaptations ou des fictions écrites pour le jeu.

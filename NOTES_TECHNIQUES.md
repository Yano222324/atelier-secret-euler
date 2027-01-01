# Notes techniques

À garder hors de la partie : ce fichier indique où se trouvent les solutions.

## Modifier

Node.js 22 ou plus récent est nécessaire.

```
npm install
npm run dev      # version de travail, http://localhost:5173
npm test         # vérifications logiques
npm run build    # recrée jeu/index.html
```

Toutes les données (textes, codes, positions, contenus des boîtes) sont dans `src/data.ts`.

| Dossier | Rôle |
|---|---|
| `src/data.ts` | source unique des données |
| `src/logic/` | règles et état de la partie, sans affichage |
| `src/gfx/` | pièce, objets, textures et documents dessinés |
| `src/vues.ts` | manipulations de chaque énigme |
| `src/ui/` | inventaire, lecteur, indices, progression, introduction |
| `src/gfx/porte.ts` | porte d’entrée, scène à part de la pièce |
| `src/audio.ts`, `src/musique.ts` | sons et musique, calculés sur place |
| `tests/` | vérifications logiques et joueur automatique |

Le joueur automatique se lance ainsi, avec Edge installé :

```
npx vite build --mode e2e
npx vite preview --mode e2e --outDir node_modules/.e2e --port 4174
node tests/e2e/joueur.mjs AB      # ou BA, ou ALT
npm run build
node tests/e2e/rejouer.mjs AB     # mêmes gestes sur la version publique
node tests/e2e/annexes.mjs        # indices, notes, réglages, nouvelle partie
node tests/e2e/doigt.mjs          # gestes tactiles, à partir des sauvegardes d’un parcours AB
```

Ajouter `MOUV=1` devant `joueur.mjs` et `rejouer.mjs` pour jouer avec les animations normales. Un seul navigateur à la fois : le jeu demande beaucoup de mémoire graphique.

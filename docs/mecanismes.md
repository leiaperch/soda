# Mécanismes

État du 25 décembre 2026. Les neuf mécanismes proposés sont dans le jeu, et les cinq bugs de l'audit sont corrigés. Les réglages chiffrés sont dans `TUNE` (`src/game/game.js`).

## Pour tout le jeu

- **L'aspiration** (`SLIPSTREAM`) : quitter la voie d'un obstacle à moins de 0,45 seconde du choc fait gagner 9 % de la vitesse maximale du niveau pendant 1,2 seconde. Trois esquives tardives de suite, à moins de 3,5 secondes d'écart, montent jusqu'à 27 %. Un choc remet le compte à zéro.
- **La canette à secouer** : les figures risquées font monter la pression (esquives, rails, anneaux, vagues, tremplins). Les rotations n'y comptent pas. Canette pleine, un double appui l'ouvre : 30 % de vitesse en plus pendant 2 secondes, et 3 secondes où les obstacles éclatent. Un choc ou une chute vide la pression. La boisson FIZZ remplit maintenant la canette. La pression se lit sous la charge et sur les deux tubes à côté du réservoir ; de la mousse sort du bouchon quand elle est pleine. Au clavier, Maj ou E l'ouvre aussi.

## Par niveau

| Niveau | Règle |
|---|---|
| The Vault | Trois anneaux par morceau de route, reliés par une ligne blanche. Chaque anneau pris de suite accélère, un anneau manqué coûte 4 de charge |
| The Stack | Deux morceaux sur trois ont un étage inondé, annoncé 2 secondes avant. Y rester coûte 20 de charge toutes les 0,9 seconde |
| The Split | À gauche, 40 m/s et 1,5 fois plus de cellules. À droite, 28 m/s et trois fois moins. Des panneaux l'annoncent, et chaque entrée a son obstacle |
| The Heights | Une rafale pousse d'une voie entière. Les flèches au sol et les manches à air donnent le sens. Glisser permet de tenir sa voie |
| The Docks | Un trou sur deux fait 24 mètres : des caisses flottent dans deux voies sur trois, amarrées au bord d'arrivée |
| The Greenhouse | Le tremplin allumé change de voie d'une haie à l'autre, et un tremplin gris ne lance pas |
| The Heartline | Les cellules passent à l'intérieur des virages, et la poussée fait toucher la voie voisine |

## Ce que disent les joueurs simulés

Six parties par niveau. « Sans jouer » ne touche à rien, « humain » rate une décision sur huit. La colonne « avant » date d'avant les corrections de bugs ; elle vient d'une autre série que l'audit (6 parties contre 8), d'où de petits écarts.

| Niveau | Sans jouer, avant | Sans jouer, maintenant | Humain, avant | Humain, maintenant |
|---|---|---|---|---|
| The Split | 83 % | 0 % | 67 % | 100 % |
| The Stack | 83 % | 17 % | 100 % | 100 % |
| The Vault | 67 % | 50 % | 100 % | 83 % |
| The Greenhouse | 33 % | 50 % | 100 % | 100 % |
| The Heartline | 17 % | 0 % | 100 % | 100 % |
| The Docks | 0 % | 0 % | 50 % | 83 % |
| The Core | 50 % | 0 % | 83 % | 100 % |
| The Market | 17 % | 0 % | 50 % | 100 % |
| The Bottling Plant | 0 % | 0 % | 50 % | 83 % |

Le joueur parfait finit les 15 niveaux. La protection de 1,2 seconde après un choc aide partout, donc The Market et The Bottling Plant sont devenus plus faciles. Ces joueurs mesurent les chocs et les morts, pas le plaisir ni la lisibilité.

## Pas fait

- Accélérer plus vite sur les niveaux courts.
- Poser des plaques d'accélération sur la route.

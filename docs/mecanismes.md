# Mécanismes

État du 25 décembre 2026. Les neuf mécanismes proposés sont dans le jeu. Les réglages chiffrés sont dans `TUNE` (`src/game/game.js`).

## Pour tout le jeu

- **L'aspiration** (`SLIPSTREAM`) : quitter la voie d'un obstacle à moins de 0,45 seconde du choc fait gagner 9 % de la vitesse maximale du niveau pendant 1,2 seconde. Trois esquives tardives de suite, à moins de 3,5 secondes d'écart, montent jusqu'à 27 %. Un choc remet le compte à zéro.
- **La canette à secouer** : les figures risquées font monter la pression (esquives, rails, anneaux, vagues, tremplins). Les rotations n'y comptent pas. Canette pleine, un double appui l'ouvre : 30 % de vitesse en plus pendant 2 secondes, et 3 secondes où les obstacles éclatent. Un choc ou une chute vide la pression. La boisson FIZZ remplit maintenant la canette. La pression se lit sous la charge et sur les deux tubes à côté du réservoir ; de la mousse sort du bouchon quand elle est pleine. Au clavier, Maj ou E l'ouvre aussi.

- **Les consignes en direct** (`_cue()`) : une flèche et un mot annoncent le prochain geste 1,15 seconde avant, et passent au vert quand il faut le faire. Chaque raison est expliquée cinq fois par partie. Les règles et les consignes sont en français ou en anglais selon le téléphone (`src/ui/words.js`).
- **Les gestes** (`src/core/input.js`) : 7 pixels suffisent pour un petit flick, deux gestes s'enchaînent sans lever le doigt, et chaque doigt est lu à part. Un saut ou une glissade demandés pendant un choc ou juste avant d'atterrir partent dès que possible.
- **Le départ** : 48 mètres sans obstacle devant elle.

## Par niveau

| Niveau | Règle |
|---|---|
| The Vault | Trois anneaux par morceau de route, reliés par une ligne blanche. Chaque anneau pris de suite accélère, un anneau manqué coûte 4 de charge |
| The Stack | Deux morceaux sur trois ont un étage inondé, annoncé 2 secondes avant. Y rester coûte 20 de charge toutes les 0,9 seconde |
| The Split | À gauche, 40 m/s et 1,5 fois plus de cellules. À droite, 28 m/s et trois fois moins. Des panneaux l'annoncent, et chaque entrée a son obstacle |
| The Heights | Une rafale pousse d'une voie entière. Les flèches au sol et les manches à air donnent le sens. Glisser permet de tenir sa voie |
| The Docks | Un trou sur deux fait 24 mètres : des caisses flottent dans deux voies sur trois, amarrées au bord d'arrivée |
| The Greenhouse | Le tremplin allumé change de voie d'une haie à l'autre, et un tremplin gris ne lance pas |
| The Heartline | Les cellules passent à l'intérieur des virages. Tenir la voie intérieure 0,45 seconde donne 12 % de vitesse et 5 de charge (`APEX`). Le virage ne fait plus que pencher la coursière : on ne touche que ce qui est dans sa voie |
| The Mall | Tapis vert : vitesse en plus. Tapis rouge, toujours au milieu : vitesse en moins et charge qui brûle |
| The Rink | Rester dans sa voie fait monter l'élan : jusqu'à 30 % de vitesse et 3,5 de charge par seconde au bout de 3,5 secondes (`glideTime`). Changer de voie ou se cogner le remet à zéro |
| The Flume | La route tombe de 5,2 mètres dans un toboggan, des obstacles ferment une ou deux voies au fond, une rampe renvoie en haut |
| The Club | Une barrière laser change toutes les 1,3 seconde et se fige 2 secondes avant l'arrivée |
| The Gumball | Un second appui en l'air ressaute. Les trous font 27 mètres, un saut simple en couvre 25 au maximum |
| The Desktop | Une fenêtre change de voie toutes les 1,15 seconde et se fige 1,9 seconde avant l'arrivée |
| The Pocket | Aucun relais, moitié plus de cellules |
| The Blue Screen | Le plantage gagne 2,3 mètres par seconde, lisible sur sa jauge. Toutes les figures le repoussent, les rotations moitié moins. Un choc lui en donne 11, et il mord comme un obstacle |
| The Core | Pente moyenne de 46 %, entre 36 et 55 %. Douze morceaux choisis dans d'autres niveaux, dont deux toboggans |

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

Le joueur parfait finit les 23 niveaux.

Niveaux ajoutés en janvier 2027, joueur « humain », six parties (dix pour The Club) : The Club 70 %, The Gumball entre 83 et 100 % selon la série, les six autres 100 %. The Docks (65 %) et The Vault (55 %), sur vingt parties, restent les plus durs. La protection de 1,2 seconde après un choc aide partout, donc The Market et The Bottling Plant sont devenus plus faciles. Ces joueurs mesurent les chocs et les morts, pas le plaisir ni la lisibilité.

## Pas fait

- Accélérer plus vite sur les niveaux courts.
- Poser des plaques d'accélération sur la route.

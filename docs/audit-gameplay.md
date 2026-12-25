# Audit du gameplay, 25 décembre 2026

## Méthode et limites

`tools/audit-gameplay.mjs` joue les 15 niveaux avec le vrai code du jeu, sans affichage. Quatre joueurs simulés passent chacun 8 parties par niveau : un qui ne touche à rien, un débutant, un parfait et un « moyen » qui réagit en retard et se trompe parfois.

Les pourcentages viennent de 8 parties par case : un écart d'une partie vaut 12 points. Ces robots mesurent les chocs, le rythme et les morts. Ils ne disent pas si un niveau est amusant, et le joueur moyen est un réglage, pas une moyenne de vrais joueurs.

Aucune des corrections proposées ici n'est appliquée. Seuls l'aspect des obstacles et le personnage ont changé.

## Vue d'ensemble

| # | Niveau | Sans rien toucher, finit | Joueur moyen, finit | Chocs/km (moyen) | Actions/min | Verdict |
|---|---|---|---|---|---|---|
| 1 | The Ring | 0 % | 88 % | 1,3 | 28 | correct |
| 2 | The Shore | 0 % | 100 % | 0,9 | 42 | un cas injuste |
| 3 | The Sugar Flats | 13 % | 100 % | 1,2 | 31 | mécanique peu sentie |
| 4 | The Market | 0 % | 75 % | 6,7 | 87 | trop dur pour sa place |
| 5 | The Greenhouse | 38 % | 100 % | 0,8 | 28 | trop simple |
| 6 | The Docks | 0 % | 50 % | 3,4 | 24 | vide, puis punitif |
| 7 | The Arcade | 0 % | 50 % | 0,3 | 26 | bug d'équilibrage |
| 8 | The Heights | 0 % | 100 % | 0,9 | 30 | trop simple |
| 9 | The Vault | 50 % | 100 % | 0,8 | 92 | évitable sans jouer |
| 10 | The Bottling Plant | 0 % | 38 % | 1,7 | 58 | le plus meurtrier |
| 11 | The Storm | 0 % | 100 % | 1,5 | 29 | correct |
| 12 | The Heartline | 13 % | 88 % | 1,2 | 42 | mécanique sans effet |
| 13 | The Split | **88 %** | 75 % | 1,4 | 19 | bug, et trop simple |
| 14 | The Stack | **88 %** | 100 % | 0,3 | **13** | trop simple |
| 15 | The Core | 13 % | 75 % | 5,6 | 63 | bug, injuste |

## Les bugs

### 1. The Core : des haies impossibles à passer

La haie mesure 3,2 m et seul un tremplin permet de la franchir. Or, plus elle va vite, plus la coursière arrive bas sur la haie : à 3,47 m du sol à 28 m/s, 3,16 m à 32 m/s et 2,48 m à 44 m/s. Le niveau monte à 44 m/s, donc la haie devient infranchissable à partir d'environ 31 m/s. Même le robot parfait s'y cogne, 59 fois en 8 parties.

Correction : calculer la distance entre tremplin et haie selon la vitesse du niveau, ou retirer les haies de The Core.

### 2. The Split : la route ne suit pas le choix

37 % des tronçons affichés appartiennent à la branche que le joueur n'a pas prise. Ils sont posés avant son choix (`src/world/track.js`, `_freeVariant`). Le nombre de bifurcations varie aussi de 10 à 40 selon la partie.

Correction : remplacer les tronçons déjà posés au moment du choix, derrière le mur de séparation, et fixer le nombre de bifurcations.

### 3. The Arcade : on meurt sans faire d'erreur

Le robot parfait ne finit que 63 % des parties. Il n'y a un relais que tous les 6 tronçons (`src/world/zones.js:341`), et le nombre de bumpers, seule autre recharge sérieuse, varie de 0,5 à 1,3 par tronçon selon le tirage.

Correction : garantir au moins un bumper par tronçon et passer le relais à 4 tronçons.

### 4. Chocs en série

Rien ne protège le joueur après un choc, et une chute le replace dans la voie du milieu sans regarder ce qui s'y trouve (`src/game/game.js`, `_fall`). Le défaut existe partout et se voit surtout dans cinq niveaux : 14 à 17 % des chocs tombent moins de 1,2 s après le précédent dans The Ring, The Shore, The Sugar Flats, The Market et The Core.

Correction : 1,2 s d'invulnérabilité avec clignotement, et retour dans une voie libre.

### 5. The Shore : la vague arrive pendant une glissade forcée

13 vagues sur 150 arrivent quand un portique oblige à glisser. Il faut alors sauter et se baisser en même temps.

Correction : décaler la vague tant qu'un portique est dans la voie du joueur.

## Les niveaux trop simples

- **The Stack.** Les cellules sont toutes à l'étage du milieu (`src/world/track.js:410`), et une seule rangée bloque un seul étage par tronçon de 48 m. Rien ne pousse à changer d'étage. Proposition : placer les cellules à l'étage libre et bloquer deux étages sur trois en fin de niveau.
- **The Split.** Le joueur qui ne touche à rien finit 88 % des parties. Proposition : 3 obstacles par tronçon au lieu de 1,6, et deux branches vraiment différentes, l'une rapide et chargée, l'autre lente et pauvre en cellules.
- **The Docks.** 9 tronçons sur 10 ont zéro ou un obstacle. Le joueur attend, puis tombe dans un trou. Proposition : des obstacles sur les pontons, et des trous annoncés plus tôt.
- **The Heights.** Le vent annoncé par le code n'est réglé dans aucun niveau, il ne reste que des trous. Proposition : remettre des rafales, signalées avant de souffler.
- **The Vault.** Rester immobile suffit une fois sur deux. Proposition : placer des obstacles sur la trajectoire du milieu.
- **The Greenhouse.** Rester dans sa voie suffit dans 38 % des parties. Proposition : changer le tremplin de voie d'une haie à l'autre.
- **The Heartline.** Le virage pousse de 0,85 m au maximum, alors qu'il faut 0,93 m pour toucher la voie d'à côté. Il ne coûte donc jamais rien. Proposition : supprimer les cellules côté extérieur du virage et en ajouter côté intérieur, pour que bien choisir sa voie rapporte.

## Les niveaux trop durs ou peu clairs

- **The Market.** Quatrième niveau, et déjà le rythme le plus élevé des niveaux au sol (87 actions par minute). Le robot parfait se cogne aussi, à la sortie des rails. Proposition : dégager 8 m après chaque rail et réduire la densité au début.
- **The Bottling Plant.** Seulement 38 % des parties finies. Glisser passe toujours sous un marteau, donc aucun n'est injuste. C'est la charge qui manque au relais (57 sur 100 en moyenne). Proposition : plus de cellules entre les marteaux.
- **The Sugar Flats.** Les collines ne changent que la vitesse, et rien ne le montre. Proposition : des cellules au sommet et une accélération visible en descente.
- **Obstacles.** Ils avaient les couleurs du décor. C'est corrigé : barre jaune pour sauter, flèches cyan pour glisser, croix rouge pour changer de voie.

## La répétition

Chaque niveau n'a que 10 tronçons différents (`src/world/track.js:12`) pour 37 à 83 tronçons parcourus. Le même revient environ tous les 400 m. Les 384 premiers mètres n'utilisent que les 4 plus faciles.

Proposition : changer les obstacles d'un tronçon à chaque passage. Augmenter le nombre de tronçons alourdirait la mémoire du téléphone.

Mesures sur 12 parties complètes par niveau (`node tools/audit-repetition.mjs 12`). « En vue » compte les obstacles des 100 m devant la coursière, et donne la part du plus fréquent. « Même geste » : sauter, glisser ou changer de voie.

| Niveau | Obstacles / 100 m | Suivant : même objet | Suivant : même geste | Plus longue série du même geste | En vue : même objet | En vue : même geste |
|---|---|---|---|---|---|---|
| The Vault | 3,6 | 100 % | 100 % | 111 | 100 % | 100 % |
| The Greenhouse | 7,5 | 73 % | 74 % | 24 | 86 % | 86 % |
| The Shore | 3,8 | 15 % | 50 % | 15 | 38 % | 66 % |
| The Market | 2,5 | 15 % | 44 % | 10 | 43 % | 65 % |
| The Bottling Plant | 3,0 | 14 % | 43 % | 8 | 43 % | 64 % |
| The Heights | 2,8 | 14 % | 39 % | 9 | 42 % | 63 % |
| The Arcade | 4,0 | 28 % | 44 % | 12 | 50 % | 62 % |
| The Split | 3,2 | 21 % | 38 % | 7 | 46 % | 61 % |
| The Ring | 4,5 | 15 % | 44 % | 8 | 37 % | 60 % |
| The Sugar Flats | 4,3 | 14 % | 44 % | 9 | 35 % | 59 % |
| The Heartline | 4,4 | 15 % | 43 % | 10 | 37 % | 59 % |
| The Core | 3,8 | 19 % | 43 % | 7 | 39 % | 56 % |
| The Storm | 8,6 | 3 % | 12 % | 2 | 30 % | 42 % |
| The Docks | 0,9 | 17 % | 38 % | 12 | 25 % | 35 % |
| The Stack | 6,3 | 0 % | 12 % | 2 | 21 % | 33 % |

- **The Vault** n'a qu'un seul obstacle, le panneau. **The Greenhouse** a 84 % de haies.
- **Partout.** La forme d'un obstacle dépend de sa place dans le tronçon (`src/world/obstacles.js`), donc un tronçon qui revient remontre exactement les mêmes objets. Le cadre jaune, cyan ou rouge est aussi le même pour tous les objets d'un même geste.
- **The Market** est dans la moyenne pour ses obstacles. Le bord de route, lui, répète le même distributeur environ 8 fois tous les 100 m, plus 4 géants derrière, et c'est aussi un des obstacles à contourner. Proposition : réserver le distributeur à la route et varier les façades.
- **The Heights.** La barre à cinq ballons (15 % des obstacles) ne ressemble à rien de connu à 14 m. Proposition : la remplacer par un objet reconnaissable. Le siphon a son bec caché par la croix rouge.

## Textes restés à l'ancienne version

« PASTEL ORBITAL AVENUE », « PINK SAND, CANDY SUN », « THE SUGAR FLATS », « MINT BELT », « BLOOM PAD » et « SLIDE UNDER THE HAMMER » datent d'avant la refonte. L'écran d'accueil parle aussi de « pastel » et de « bubblegum ».

## Ordre proposé

1. Les cinq bugs.
2. The Stack, The Split, The Docks, The Heights et The Vault, les plus vides.
3. The Market et The Bottling Plant, pour une difficulté qui monte régulièrement.
4. La répétition, puis The Greenhouse, The Heartline, The Sugar Flats et les textes.

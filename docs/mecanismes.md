# Mécanismes : propositions

Écrit le 25 décembre 2026, à partir de l'audit (`docs/audit-gameplay.md`). Rien de ce document n'est dans le jeu. Chaque proposition change des règles, donc Léïa choisit.

Le coût est estimé en taille : petit (un réglage ou une règle), moyen (un nouvel élément sur la route), grand (un nouvel élément, son dessin, son affichage et ses tests).

## Ce qui manque

Le jeu a quatre gestes : changer de voie, sauter, glisser, tourner en l'air. Sept niveaux ont une mécanique faible : The Stack et The Split se finissent 7 fois sur 8 sans toucher à rien, The Vault une fois sur deux, The Greenhouse 3 fois sur 8. Dans The Docks et The Heights, on contourne des trous, et le virage de The Heartline ne coûte rien.

Un niveau tient quand son geste revient souvent, que l'ignorer coûte et que bien le faire rapporte.

## Deux mécanismes pour tout le jeu

### 1. Secouer la canette

Chaque figure réussie fait monter la pression dans la canette que la coursière porte dans le dos. Canette pleine, un double appui la débouche : 3 secondes de jet de mousse, plus vite, et les obstacles éclatent. C'est l'effet du pouvoir FIZZ qui existe déjà, mais gagné par le jeu au lieu d'être ramassé. Un choc avant de la déboucher vide la pression.

- **Pourquoi :** le jeu s'appelle SODA et la canette ne sert qu'à montrer la charge. Le joueur choisit quand prendre un risque, et la vitesse devient une récompense.
- **À trancher :** la canette montre déjà la charge, il faudrait un second signe pour la pression. L'appui en l'air sert déjà aux rotations. FIZZ devrait alors changer de rôle ou disparaître des bonus à ramasser.
- **Coût :** moyen.

### 2. L'aspiration

Frôler un obstacle donne 1 seconde d'accélération, en plus des points du « CLOSE ONE » actuel. Enchaîner les frôlements garde la vitesse.

- **Pourquoi :** la vitesse dépend aujourd'hui surtout du temps écoulé. Ici, elle récompense le jeu risqué.
- **À trancher :** la vitesse vide la charge plus vite, donc le gain doit compenser.
- **Coût :** petit.

## Un mécanisme par niveau faible

| Niveau | Proposition | Ce que le joueur apprend | Coût |
|---|---|---|---|
| The Vault | Des anneaux en série qui changent d'étage et de voie, et un courant qui accélère tant qu'on reste dans la ligne | suivre une trajectoire | moyen |
| The Stack | Un étage sur trois se remplit de soda, annoncé 2 secondes avant : il faut en sortir | lire les étages à l'avance | moyen |
| The Split | Une branche rapide et chargée, une branche calme et pauvre en cellules, annoncées par un panneau | choisir selon sa charge | moyen |
| The Heights | Des rafales annoncées par des manches à air, qui poussent d'une voie entière | se placer avant la rafale | moyen |
| The Docks | Des caisses qui dérivent au-dessus des trous et servent d'appui | enchaîner deux sauts | moyen |
| The Greenhouse | Le tremplin change de voie d'une haie à l'autre, et un tremplin fané ne lance pas | chercher le bon tremplin | petit |
| The Heartline | Les cellules passent à l'intérieur du virage, et la poussée peut faire toucher la voie d'à côté | choisir sa voie avant le virage | petit |

## La vitesse, côté règles

La passe de vitesse ne touche que l'image et le son. L'accélération reste la même, entre 0,14 et 0,30 m/s de plus chaque seconde selon le niveau. The Ring se termine ainsi à 31 m/s pour un maximum prévu de 44, soit la moitié de la plage. The Shore, The Sugar Flats, The Market, The Arcade, The Vault et The Bottling Plant n'atteignent pas non plus leur maximum.

Trois réglages possibles, du plus discret au plus marqué :

1. Accélérer plus vite sur les niveaux courts, pour que chaque niveau atteigne son maximum aux trois quarts du parcours.
2. Poser des plaques d'accélération sur la route, dans une voie à la fois.
3. Lier la vitesse au jeu, avec la canette ou l'aspiration.

Le premier rend les niveaux plus durs. Les haies de The Core, infranchissables au-dessus d'environ 31 m/s, doivent être corrigées avant.

## Ordre conseillé

1. Les cinq bugs de l'audit, parce que The Split et The Core ne peuvent pas être réglés sans eux.
2. L'aspiration, The Greenhouse et The Heartline : trois petits lots, qui montrent vite si la direction plaît.
3. The Stack et The Split, les deux niveaux qui se finissent sans jouer.
4. The Vault, The Heights et The Docks.
5. La canette à secouer, une fois l'aspiration jugée en jouant.

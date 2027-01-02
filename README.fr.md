<p align="center"><a href="https://leiaperch.github.io/soda/"><img src="docs/images/title.jpg" alt="Écran titre de SODA" width="100%"></a></p>

<h1 align="center">SODA</h1>

<p align="center">Un runner à un pouce dans un monde Y2K de plastique translucide, de chrome et de soda.<br>
<a href="https://leiaperch.github.io/soda/">Jouer dans le navigateur</a> · <a href="https://www.altaxia.fr/projets/soda/">Page du projet</a> · <a href="README.md">Read in English</a></p>

On joue une coursière en rollers antigrav dont la charge baisse sans arrêt. Un choc en coûte beaucoup mais ne tue jamais : la course finit quand la jauge est vide. C'est en patinant proprement et en prenant des risques qu'on la garde pleine.

Il n'y a rien à acheter et rien à améliorer entre deux courses. On va plus loin en jouant mieux.

| | |
|---|---|
| ![The Ring, avenue orbitale pastel](docs/images/ring.jpg) | ![The Shore, un océan de soda](docs/images/shore.jpg) |
| ![The Greenhouse, barrée par une haie](docs/images/greenhouse.jpg) | ![The Market, une nuit au néon](docs/images/market.jpg) |
| ![The Docks, une passerelle entre des barils](docs/images/docks.jpg) | ![The Arcade, un flipper géant](docs/images/arcade.jpg) |

## Commandes

| Action | Tactile | Clavier |
|---|---|---|
| Changer de voie | Glisser à gauche ou à droite | Flèches gauche et droite, ou Q et D |
| Sauter | Glisser vers le haut ou toucher | Flèche haut, Z ou Espace |
| Glisser au sol, ou grab en l'air | Glisser vers le bas | Flèche bas ou S |
| Ouvrir la canette quand elle est pleine | Toucher deux fois | Maj ou E |

## Le jeu

- Les obstacles n'ont ni flèche ni code couleur. Leur forme dit s'il faut sauter, glisser ou contourner.
- Les figures s'enchaînent. L'enchaînement est rendu en charge quand il se termine, et perdu en cas de choc.
- Les figures risquées secouent aussi la canette qu'on porte dans le dos. Pleine, elle s'ouvre et donne un coup de vitesse qui brise les obstacles.
- Il y a six boissons à ramasser, jamais plus de trois dans la même zone, pour que chacune se reconnaisse à sa couleur.

Vingt-trois zones se suivent, et chacune change une règle. Finir une zone ouvre la suivante.

| Zone | Règle |
|---|---|
| The Ring | Trois voies. Sauter, glisser, survivre. |
| The Shore | La houle arrive par derrière. Il faut être en l'air quand elle passe. |
| The Sugar Flats | De vraies collines. On ralentit en montée, on accélère en descente. |
| The Market | Glisser sur les rails pour passer la foule. |
| The Greenhouse | Des haies barrent toutes les voies. Seul un tremplin allumé les franchit. |
| The Docks | La passerelle s'arrête. On saute les trous, on prend les caisses. |
| The Arcade | On est la bille. Il faut enchaîner les bumpers. |
| The Heights | Il manque des panneaux, et les rafales font changer de voie. |
| The Vault | On vole. Il faut suivre les anneaux. |
| The Bottling Plant | Des marteaux capsuleurs frappent en rythme. |
| The Storm | Les débris sont en l'air, et la coursière aussi. |
| The Heartline | Il faut serrer l'intérieur des virages : les cellules y sont, et on en ressort plus vite. |
| The Split | Deux routes : une rapide et riche, une calme et pauvre. |
| The Stack | Trois routes superposées, dont une se remplit de soda. |
| The Mall | Des tapis roulants : le vert porte, le rouge freine. |
| The Rink | On est sur la glace. Les changements de voie partent en retard, il faut tourner tôt. |
| The Flume | La route plonge dans un toboggan. On choisit sa voie pendant la chute. |
| The Club | Des barrières laser passent de bas en haut. On saute ou on glisse. |
| The Gumball | Les trous sont trop larges pour un seul saut. Il faut ressauter en l'air. |
| The Desktop | Des pop-ups sautent d'une voie à l'autre, puis se figent quand on approche. |
| The Pocket | Aucun point de recharge. Seules les cellules maintiennent en vie. |
| The Blue Screen | Un plantage nous poursuit. Les figures le repoussent, les erreurs le rapprochent. |
| The Core | Une vraie plongée vers le noyau. Tout arrive à la fois, et plus vite. |

## Fonctionnement

- Chaque zone est décrite dans [`zones.js`](src/world/zones.js) : ciel, lumière, route, obstacles, boissons et règle. Le générateur de piste lit cette description, donc le même code construit une pleine mer et une rue au néon.
- Les suites d'obstacles sont écrites à la main et choisies selon la vitesse. Leur position n'est jamais tirée au hasard.
- Un tronçon de ville est fusionné en quelques maillages, construit une fois puis recyclé quand on avance. La courbure de la route n'existe que dans le shader, donc les collisions se calculent sur une piste plate.
- Le corps de la coursière est généré par un script, à partir de champs de distance posés autour d'un squelette. Voir [`build-courier.mjs`](tools/build-courier.mjs).
- Les bruitages sont synthétisés dans le navigateur avec Web Audio.
- La version Android est empaquetée avec Capacitor et fonctionne hors ligne.

## Lancer le projet

Il faut Node.js.

```bash
npm install
npm run dev
```

Le jeu s'ouvre sur http://localhost:5184. Les fichiers d'animation de la coursière viennent de Mixamo et ne sont pas dans ce dépôt : dans une copie locale, son corps ne s'anime pas. La version Android, les réglages et les choix de conception sont détaillés dans les [notes de développement](docs/development.md) (en anglais).

| Dossier | Contenu |
|---|---|
| `src/core` | Commandes, graine aléatoire, constructeur de géométrie |
| `src/render` | Moteur de rendu, matières, courbure de la route |
| `src/world` | Zones, piste, obstacles, boissons, décor |
| `src/game` | Règles, joueuse, figures, records, son |
| `tools` | Générateur de la coursière et contrôles du gameplay |
| `android` | Projet Capacitor |

Fait avec three.js, GLSL, Vite et Capacitor, sans moteur de jeu.

## État

Le jeu se joue en ligne. La version Android est prête à construire, mais elle n'est pas encore sur Google Play.

## Crédits et droits

- Conception et code : Altaxia
- Squelette et mouvements de la coursière : Mixamo, pour ce jeu uniquement
- Polices : Titan One et Fredoka, SIL Open Font License

Ce dépôt n'a pas de licence libre. Le code peut être lu et le jeu lancé ; pour réutiliser quelque chose, musique comprise, merci de demander.

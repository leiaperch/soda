# SODA — note de passation

Mise à jour le 2026-12-25 : refonte « Sous pression » validée, coursière et
obstacles refaits, audit du gameplay écrit, formes variées à chaque passage et
passe de vitesse faites. Tout ce qui suit est ce qu'on ne peut pas déduire du code ni de
l'historique git.

---

## En cours : refonte visuelle « Sous pression »

Un monde Y2K de plastique translucide, de chrome et de plaques irisées, rempli
de soda. Une zone, un parfum : chacune a son liquide, son contenant et sa
silhouette. Mécaniques, musiques et parcours ne changent pas.

**État : les 15 zones sont faites, commitées en local, pas poussées. Léïa a
validé le décor Y2K** (« le revamp est bien »), après avoir refusé une première
extension : « un peu trop candy land et pas assez Y2K ». Ne pas revenir aux rayures, bouées, sucettes, agrumes, matelas gonflables et pastels
laiteux. Comparaison : `shots/avant-apres-y2k.png` (dossier ignoré par git).

- `props.soda: true` active normales sortantes du `Builder`, tenue de la
  coursière (`game/kit.js`), bulles d'ambiance (`world/fizz.js`).
- `render/soda.js` porte les matières, dont `chrome` (son propre reflet, cuit
  par zone) et `pearl` (film irisé, teinté par la couleur de la zone).
- La coursière se construit avec `node tools/build-courier.mjs`, qui écrit
  `public/models/courier.bin` à partir du squelette `tools/assets/courier-b.fbx`.
  Couettes simulées dans `game/tails.js`, roues tenues au sol par `footing.js`.
  Léïa trouvait la précédente « très moche », la nouvelle reste à juger.
- Aucun panneau ni code couleur sur les obstacles : Léïa a refusé les barres,
  flèches et croix (« dégueulasse »). Un obstacle se reconnaît à sa forme : bas
  pour sauter, en l'air pour glisser, haut pour contourner.
- `world/soda/objects.js` : un objet du quotidien par zone et par verbe, à ses
  propres couleurs (canette, cabine, pompe à essence). Les
  boîtes `b.box` partent du bas, les `b.puff` du centre.
- `world/effects.js` et `render/sprites.js` : bulle FIZZ, ouverture de la canette,
  éclatement, choc, aspiration et un effet par boisson. Tout passe par un seul
  maillage de 230 sprites. Route claire : un effet pâle ou additif y disparaît,
  chaque sprite porte donc une couleur saturée et un bord foncé.
- `Track.shatter` replie les sommets de l'obstacle éclaté, `#mend` les remet au
  recyclage du tronçon.
- `world/soda/gadgets.js` : 12 formes communes, trois formes par verbe et par zone.
- `world/obstacles.js`, `castForms` : chaque tronçon a trois habillages
  (`DRESSINGS`, `world/chunks.js`), changés à chaque passage. Les places et les
  zones de choc ne bougent pas.
- `world/rush.js` : bornes au bord de route et traînées d'air. Avec `CHASE` et
  `sense` (`game/game.js`), la caméra se rapproche selon la part de vitesse
  atteinte à l'arrivée du niveau. Élargir le champ seul ralentit le décor
  lointain. Ne pas baisser la caméra : des portiques montent à 4 m.
- Formes communes dans `world/soda/vessels.js`, un fichier par zone à côté.
- `zone.bloom` règle le bloom par zone : avec le seuil commun, le plastique
  brillant brûlait 45 % de l'image.
- Pas de bouteille galbée ni de vague blanche sur canette : trop proches d'une
  marque déposée.

Contrôles, à relancer après chaque retouche :

- `node tools/audit-hitboxes.mjs` : 68 formes, 0 hors gabarit.
- `node tools/audit-chunks.mjs` : budget de 36 000 triangles par tronçon. The
  Stack et The Market sont juste dessous.
- `node tools/audit-gameplay.mjs [parties] [zones]` : quatre robots jouent chaque
  zone, une ligne de mesures par zone.
- `node tools/audit-repetition.mjs [parties] [zones]` : part du même objet et du
  même geste, séries, mécaniques par partie.
- `node tools/sim-presses.mjs` : sort en erreur si un marteau frappe à distance.
- Temps d'image : rendre 12 images puis un seul `readPixels`. Un `readPixels`
  par image ajoute environ 20 ms d'attente et donne 28 ms partout.

## Gameplay : mécanismes livrés, à juger en jouant

Les cinq bugs de l'audit et les neuf mécanismes sont dans le code, commités en local. Règles et mesures dans `docs/mecanismes.md`. `SODA-test.apk` (15 zones ouvertes) les contient ; elle n'a été lancée ni sur téléphone ni dans l'émulateur.

- La vitesse gagnée passe par `src/game/surge.js`, ajoutée à l'allure du niveau puis retirée avant la rampe. Écrire dans `speed` à la place la rendrait permanente.
- `src/world/movers.js` porte les caisses et l'inondation. `raftX()` sert au dessin et à la collision.
- Les caisses sont amarrées au bord d'arrivée : centrées, elles créaient une bande de vitesses où sauter au bord faisait tomber.
- Pas d'obstacle à sauter juste après un trou des Docks : la gravité y est faible et le saut retombe dans le trou suivant.
- Les signaux au sol des rafales sont blancs sur noir.

Prochaine étape : le retour de Léïa après avoir joué, d'abord sur les objets et les effets refaits, puis sur The Docks, The Vault et la fréquence de la canette. Ensuite, les textes et captures du store. The Greenhouse et The Vault se finissent encore une fois sur deux sans jouer.

## Où en est le jeu

**Quinze zones**, chacune avec sa propre mécanique, jamais un repeint :

| Zone | Mécanique |
|---|---|
| THE RING | apprentissage des trois verbes |
| THE SHORE | houle mobile qui rattrape par derrière |
| THE SUGAR FLATS | relief réel, la gravité donne et reprend |
| THE MARKET | grind sur rails |
| THE GREENHOUSE | haies infranchissables sauf par pad |
| THE DOCKS | gravité basse, la passerelle s'arrête |
| THE ARCADE | bumpers à enchaîner |
| THE HEIGHTS | dalles manquantes |
| THE VAULT | vol, grille 3×3 (altitude basse = la route) |
| THE BOTTLING PLANT | marteaux de capsulage cadencés — **timing**, pas placement |
| THE STORM | pont supérieur + débris aériens |
| THE HEARTLINE | la route tourne et déporte |
| THE SPLIT | embranchement, on s'engage d'un côté du mur |
| THE STACK | trois routes superposées |
| THE CORE | medley : chaque chunk bâti depuis une zone donneuse, repeint néon |

## Play Store — état exact

**Fait :**
- Compte développeur validé, application créée sous le paquet **`com.soda.game`**
  (définitif une fois publié — il a été renommé depuis `cloud.pandaerp.soda`).
- Clé de signature créée : `soda-upload.jks` à la racine, mot de passe dans
  `android/keystore.properties`. **Les deux sont gitignorés.**
- AAB signé qui sort de `./gradlew bundleRelease`, ~43 Mo, signature vérifiée.
- Tous les visuels dans `store/` : fiche EN et FR, feature graphic 1024×500,
  6 captures téléphone 1080×1920, 4 tablette 7", 4 tablette 10", et le pack
  Google Play Games sur PC (logo transparent, image de présentation, 6 captures
  16:9).
- Icône et splash Android générés par `tools/make-icons.mjs`.
- Politique de confidentialité en ligne : `leiaperch.github.io/soda/privacy.html`

**Reste :**
- **12 testeurs pendant 14 jours** en test fermé. Meilleure piste : le Discord RP.
  Recruter 15 et non 12, un désistement remet le compteur à zéro.
- Formulaires Data safety (brouillon dans `store/play-listing.md`) et
  classification du contenu.
- Valider « jouable hors ligne » en mode avion sur le build de release.
- **Sauvegarder le `.jks` hors de ce PC.** Perdu = plus jamais de mise à jour.

## Construire

```powershell
# JAVA_HOME systeme est en Java 8, Gradle exige 11+
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
npm run build ; npx cap sync android
cd android ; .\gradlew.bat bundleRelease     # AAB signe, pour Play
cd android ; .\gradlew.bat assembleDebug     # APK, pour le telephone
```

Dev : `npm run dev` (port 5184, entrée `soda` dans `~/.claude/launch.json`).
Déploiement Pages : `gh workflow run pages.yml` (manuel, volontaire).

---

## Ce qui reste ouvert dans le code

1. **La nouvelle coursière et les nouveaux obstacles restent à juger en jouant.**
   Vérifiés en simulation et à l'écran, pas sur téléphone.
2. **Textes et visuels du store périmés.** `index.html`, le manifeste et
   `store/` parlent encore de ville pastel et de bubblegum, et les captures
   montrent l'ancien décor.
3. **La descente perpétuelle du Core** (`drop: 0.22`) a une histoire de trois
   versions ratées documentée dans `zones.js`. Elle est active et validée
   visuellement, mais c'est le réglage le plus fragile du projet.
4. **`store/` contient de vieux fichiers du 1er août** (`LISTING.md`,
   `store-shot-*.png`, `store-feature-1024x500.png`) qui ne correspondent plus
   au jeu. À supprimer.
5. **Un fragment de tableau dupliqué** traîne dans `store/play-listing.md`
   vers la section Screenshots, séquelle d'un remplacement raté.
6. Jamais faits : ghost replay, Daily Run, traduction du jeu (seule la fiche
   est traduite).

---

## Pièges à ne pas redécouvrir

**`new THREE.Color('hsl(210 90% 55%)')` rend BLANC.** three.js n'accepte que la
forme à virgules. La syntaxe CSS moderne échoue en silence. Ça a coûté trois
tours de réglages de palette : je montais la saturation, changeais l'éclairage,
et rien n'arrivait jamais au moteur. Test décisif : `.getHexString()`.

**Vérifier au format de l'écran de la joueuse.** Elle joue en 16:9 large ; mes
captures étaient en portrait téléphone. Tout ce qui clochait — les billboards
et portiques peints en noir codé en dur — était sur les bords, hors de mon
cadre. Mes mesures étaient exactes et mes conclusions fausses.

**Quand un réglage n'a AUCUN effet, il n'arrive pas.** Ce n'est presque jamais
un mauvais dosage. Tester la valeur isolément avant de tourner le bouton une
deuxième fois.

**`Builder.at()` ne tourne qu'autour de Y.** Un `cyl()` à l'intérieur se dresse
à la verticale. Ce défaut a été livré cinq fois. Pour un plan incliné, utiliser
`quad()`/`tri()` avec des points explicites.

**Un pool trop petit fabrique des obstacles invisibles.** Le pool de marteaux
était à 8 pour 9 presses à portée : la neuvième tuait sans être dessinée.
Trier par proximité, et surdimensionner.

**Décider dans une seule boucle.** Deux fois le même bug : le pont de la
tempête et la tranchée du Core avaient chacun deux tronçons en portée, et
celui où la joueuse n'était *pas* annulait celui où elle était. La sortie doit
être décidée une fois contre tous les éléments, jamais élément par élément.

**Ne jamais mettre du pastel sur un canal émissif.** Ce qui crame, c'est la
clarté, pas la saturation. Saturation au plafond, clarté tenue en laisse.

---

## Méthode

**Tous les vrais défauts de cette session ont été trouvés par Leïa en jouant.
Aucun par mes vérifications automatiques.** Les mesures servent à confirmer une
correction, pas à trouver un problème. Avant de conclure quoi que ce soit sur
une zone, la jouer.

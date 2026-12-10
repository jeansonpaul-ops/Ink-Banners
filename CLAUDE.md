# Ink & Banners — contexte projet et kit visuel

## Le jeu (état réel du dépôt)
- Jeu de stratégie **au stylet pour iPad**, livré en PWA (GitHub Pages : `jeansonpaul-ops/Ink-Banners`).
- Principe : on **trace les ordres de ses régiments au stylet** sur une carte peinte, puis la **bataille se joue en 3D** (three.js).
- Campagne au tour par tour + batailles en temps réel. Campagnes : Japon (Kyōto, invasions mongoles), guerre des Gaules, siège de Paris. Mode bataille libre (trésor, recrutement, météo).
- **Carthage et la campagne Hannibal sont retirées du jeu depuis le 9 déc. 2026**, en attendant leurs modèles Tripo. Les fichiers `carthage-*` restent dans `assets/` mais ne sont plus chargés ni mis en cache ; la définition complète est dans l'historique git (commit `6d4dd7a`). Six factions jouables.
- **Rythme des batailles** : constantes `TEMPO` (0,35 : pertes, tirs, usure et peur au contact) et `MOVE` (0,75 : déplacements) en tête du script. Les charges gardent 70 % de leur choc. Mesuré en simulation IA contre IA : 50 % de pertes vers 45 s au lieu de 25 s, fin de bataille vers 2 min 30 au lieu de 1 min 20. Le bouton de vitesse propose aussi ×½.
- Fichiers : `index.html` (HTML et tout le CSS), `js/` (le code, découpé le 10 déc. 2026), `sw.js` (cache hors ligne, constantes `CACHE` et `LAZYC`), `manifest.webmanifest`, `assets/`, `icons/`, `beta/` (généré, ne pas éditer), `tools/release.py`, `tools/beta.py`, `tools/bench.py`, `tests/smoke.py`, `tests/equilibrage.md`.
- **Code (`js/`)** : scripts classiques chargés dans l'ordre par `index.html`, qui partagent leurs constantes globales (pas de modules ES, pas de compilation). Données : `unites.js` (TY, FACTIONS), `campagnes.js` (CAMPS). Logique : `base.js` (outils, constantes, `BUILD`, `TEMPO`/`MOVE`), `terrain.js`, `sons.js`, `scene.js`, `figurines.js` (figs et figs3), `armees.js`, `simulation.js`, `ia.js` (trois niveaux), `deroulement.js` (fin, chronique), `campagne.js` (sauvegardes, carte), `enligne.js`, `menus.js`, `guide.js` (bataille guidée, conseils, pronostic), `hud.js` (bandeau, barre, fiche), `commandes.js` (caméra, saisie, lasso, calque des ordres), `rendu.js` (boucle, démarrage). Attention : un appel fait au chargement d'un fichier ne voit que les fichiers déjà chargés.
- **Mise en ligne** : `python3 tools/release.py --test` régénère les listes du cache (`sw.js`), incrémente `CACHE` et le numéro de version affiché dans Règles (`BUILD`), puis lance le test de fumée. Le même test tourne sur GitHub Actions à chaque envoi. Ne plus éditer les listes `FILES` et `LAZY` de `sw.js` à la main.
- **Hors ligne progressif (10 déc. 2026)** : l'installation ne précharge que le cœur du jeu (environ 5 Mo, `FILES`). Les figurines (`assets/figs3/`, `assets/figs/`, environ 27 Mo, liste `LAZY`) sont gardées au premier usage dans un cache à part (`LAZYC`, nommé d'après leur contenu : une nouvelle version du jeu ne les retélécharge pas). Règles › Hors ligne › « Préparer toutes les armées » télécharge le reste avec la progression. Faction jamais jouée et pas de réseau : retour automatique aux anciennes figurines ou aux soldats procéduraux.
- **Version bêta (10 déc. 2026)** : pour les premiers joueurs, à l'adresse `…/Ink-Banners/beta/`. On développe sur la branche **`dev`** ; `python3 tools/beta.py --push` (depuis dev, arbre propre) copie index.html, js/, le manifeste et un service worker propre dans le dossier `beta/` de **main**, après un test de fumée sur la bêta. La racine de main reste la version normale. Passage en version normale : `git checkout main && git merge dev && python3 tools/release.py --test && git push`. La bêta partage les images de la racine (`<base href="../">`) : une image nouvelle de dev est ajoutée à la racine de main, une image modifiée n'arrive qu'au passage en version normale (le script le signale). La bêta (`BETA`, détectée par l'adresse) range ses parties sous `ebeta-…` au lieu de `eb-…`, s'installe à part sur l'écran d'accueil (« I&B bêta »), affiche un badge Bêta et peut reprendre les parties de la version normale (Règles › Version bêta).
- **Mode en ligne (branche dev, 10 déc. 2026)** : salon Firebase Realtime Database (`js/enligne.js`, `fbRooms`), même interface que l'ancien salon Claude (`join/on/emit/leave`). Chaque joueur écrit sa dernière valeur par type de message sous `rooms/<eb-code>/<hello|setup|orders|snap>/<joueur>` (effacée à la déconnexion) ; salons de la bêta en `ebb-<code>`. Le SDK (compat 10.12.2, gstatic) n'est chargé qu'à l'ouverture du mode en ligne. Règles : `firebase/database.rules.json` (codes de 4 lettres, types connus, 40 Ko max, pas de lecture de la liste des salons). Projet Firebase : **« Game » (`stockscan-bcdaa`)**, où Paul range ses jeux ; base en Belgique (`europe-west1`). Dossier de déploiement des règles sur le PC : `Downloads\ink-banners-firebase`. Testé à deux pages avec une imitation de Firebase, pas encore avec le vrai service.
- **Service worker** : le site `jeansonpaul-ops.github.io` est partagé avec d'autres applis et avec la bêta, donc `sw.js` ne supprime que ses propres caches (préfixe `ink-` ou `beta-ink-`) et ne répond qu'aux pages de son dossier.
- **Sauvegardes** : version 3 (`SAVE_V`). Une sauvegarde d'une ancienne carte est convertie (`migrateCamp`), jamais écrasée ; si elle est illisible, l'original est gardé sous `<clé>-ancienne-<date>`. Pour renommer une province, ajouter `renamed:{ancienne:'nouvelle'}` à la campagne. Export et import de toutes les parties dans Règles › Sauvegardes.
- Cible principale : iPad + Apple Pencil, Safari, installé sur l'écran d'accueil, **hors ligne**.

- **Guide du joueur (`guide.js`, 10 déc. 2026)** : bataille guidée en 5 étapes (`startTuto`, `cfg.tuto`, consigne dans `#note`, fin mémorisée dans `eb-tuto-done`), proposée en tête de l'écran Bataille tant qu'elle n'est pas faite et rejouable depuis Règles. Conseils de situation montrés une seule fois (`tip`, `eb-tips` : carré contre la cavalerie, déroute, munitions, moral). Pendant un tracé, `#dtip` sous la plume : terrain traversé ou pronostic du combat (`odds`, calqué sur `step()` : flanc, colline, rivière, piques contre chevaux, charge). Le pronostic s'affiche aussi quand on donne l'ordre d'attaque (pas en ligne). Carte de la barre bordée d'ambre qui pulse sous 30 de moral (`.uc.shaky`).
- **IA en trois niveaux (`ia.js`, 10 déc. 2026)** : `cfg.ail` (0 Recrue, 1 Capitaine par défaut, 2 Maréchal), choisi dans l'écran Bataille. Recrue : 4 s entre deux décisions, fonce sur le plus proche, ni carré ni tirailleurs, général passif. Capitaine : l'IA d'origine (2,5 s). Maréchal : 1,5 s, plan tenir/assaut, cavalerie gardée jusqu'à l'accrochage puis prise à revers, tirs concentrés, attaques à plusieurs, repli en ordre sous 35 de moral. Mesuré en miroir contre Capitaine : Maréchal gagne 64 %, Recrue 38 % (120 combats chacun). Campagnes : Capitaine.
- **Banc d'équilibrage** : `python3 tools/bench.py` (IA contre IA, armées de 4 000 koku tirées au hasard, 20 combats par paire, environ 20 min) écrit `tests/equilibrage.md`. Cible : chaque faction entre 45 et 55 % au total. À 20 combats par paire, une case a environ ±11 points d'incertitude. Premier passage (10 déc. 2026) : écart ramené de 38–67 % à 40–56 % (arquebuses japonaises et chevaliers affaiblis ; Mongols, Gaulois et légionnaires renforcés ; archers montés mongols à 400 koku). Rome relevée ensuite (vélites : portée 180, 10 javelots, plus solides au contact) : 47 % sur 150 combats.

## Identité visuelle (adoptée le 6 déc. 2026 : chronique héraldique)
Le style japonisant d'origine (washi, pinceau, paravent) est **remplacé dans toute l'interface** par l'identité « sceau & bannière ».
Le jeu 3D, la carte de campagne et les couleurs des armées (indigo = toi, vermillon = ennemi) **ne changent pas**.

```css
--wax:#5a1d2f; --wax2:#3a0f1d; --waxD:#2e0c1a;   /* cire : boutons d'action, onglets actifs, titres */
--gilt:#c9a25e; --giltL:#e8cf95;                 /* or : filets, emblèmes, textes sur cire */
--parch:#d7bf96;                                 /* parchemin (teinte posée sur le papier washi.jpg) */
--brush:"Cinzel";  --serif/--sans:"EB Garamond"  /* polices hors ligne dans assets/fonts */
```
- Les surcharges CSS sont dans le bloc `IDENTITÉ HÉRALDIQUE`, juste avant `three.min.js` dans `index.html`. Modifier là, pas dans les anciens blocs.
- Fond de tous les écrans de menu : `ib-fond-scriptorium.webp`. Panneaux = parchemin bordé d'or. `.seal` = image du sceau (le kanji est masqué).
- Menu principal : logo + **4 bannières suspendues** (Campagnes, Bataille, En ligne, Règles & paramètres). Elles sont en 4 colonnes en paysage et en 2×2 en portrait. **Aucun réglage sur le premier écran.**
- Réglages (Graphismes Encre / Simple) : en tête de l'écran **Règles & paramètres** (`help()`). Les boutons portent `data-r="help"` pour que l'écran se réaffiche après un changement.
- **Kanji réservés au Japon** (clan samouraï et clans japonais des campagnes). Les autres factions utilisent des abréviations latines (sceau des Mongols : `KHAN`, unités `Lan Gar ArM Bom Cav Khn`). Toute nouvelle faction suit cette règle.
- **Intro** (`#intro`, en tout début de `<body>`) : scriptorium, 3 phrases de chronique, chute du sceau, logo qui se déroule, trait de plume, puis « Touche l'écran ». Un toucher saute à la fin, un second ouvre le menu. Le bouton « Passer » sort directement. Si « animations réduites » est activé, l'intro s'affiche directement à l'état final.
- Le HUD de bataille doit rester sur une seule ligne à 1180 px (`font-size-adjust:.44` sur le HUD, `.go` en 14 px).
- **Interface de bataille (refonte du 9 déc. 2026, après critique UI/UX)** :
  - Fiche de régiment (`renderCard`, `placeCard`) **rangée au bord droit** (ton armée se déploie à gauche, ou en bas en portrait), compacte : description et terrain derrière le bouton « i » (`cardMore`, mémorisé dans `eb-card-more`). Elle glisse hors de l'écran pendant un tracé ; la consigne du haut passe alors à gauche (`.stage.carded`).
  - Caméra : une **boussole** (`#cCmp`, en bas à gauche) ouvre les six commandes (`.camw.open`).
  - Vue d'ensemble `homeView(side)` : en **portrait, la carte est tournée d'un quart** (ton armée en bas). Recul maximal porté à 2 600.
  - Drapeaux des régiments agrandis avec la distance (×1 à ×2,4) pour rester lisibles de loin.
  - Barre des régiments : cartes souples (94 à 176 px) qui tiennent toutes à l'écran ; effectif et état, nom sur deux lignes, barres hommes et moral légendées par leurs pictos ; fondu à droite si elles débordent.
  - **Lasso au stylet** : un trait qui part d'un endroit vide et se referme autour de régiments les choisit tous (`grp`, `inPoly`). Fiche de groupe (`groupCard`) : formation et allure pour tous. Un chemin tracé depuis l'un d'eux est suivi par tous en gardant leur écart ; toucher un ennemi les envoie tous à l'attaque. Toucher un autre régiment ou le vide défait le groupe.
  - Fin de bataille : page de chronique (`finish`, classe `.fin`) avec sceau qui frappe (animation coupée si « animations réduites »), une phrase de chroniqueur et le registre des deux armées régiment par régiment.
- **Mouvement (9 déc. 2026)** : une seule courbe `cubic-bezier(.22,1,.36,1)` ; 160 ms pour les retours au toucher, 240 ms pour la fiche, 400 ms pour les écrans. Tout est coupé si « animations réduites » (`RM()` côté JS, règle CSS globale).
  - La barre des régiments et la fiche ne sont plus reconstruites à chaque `hud()` (4 fois par seconde) : construites une fois (`barKey`, `cardKey`), puis mises à jour en place. Les barres glissent (`bar()` contient un `<b>` mis à l'échelle par `--v`, helper `setBar`), les effectifs défilent (`tweenNum`, avancé par `stepNums` dans la boucle), une perte fait clignoter la carte en vermillon (`flash`).
  - Fiche : entre et sort en glissant (`.card.on` / `.card.out`), le contenu se fond quand on change de régiment (`#cInfo.swap`).
  - Toucher une carte de la barre : la caméra glisse vers le régiment s'il est hors champ et un cercle de cire s'étend autour de lui (`pingUnit`, `#ping`).
  - Ordre scellé : l'encre fraîche brille puis sèche (0,55 s, `u.ordT`) et une goutte de cire est frappée au bout du chemin.
  - Lancement : bannière « La bataille commence » et légère avancée de la caméra. Fin : arrêt sur image, recul de la caméra (1,1 s) puis la chronique monte (`ovTok` évite qu'un autre écran soit écrasé).
  - Écrans (`showOv`) : fondu du fond à l'ouverture, montée du parchemin à chaque changement. Boussole : le menu s'ouvre en fondu depuis le bouton, l'aiguille suit l'orientation de la caméra.

## Kit pictos (dans `assets/pictos/`, intégré le 6 déc. 2026)
- `manifest.json` : correspondance kit → unités du jeu (faction, type `taisho/yari/samu/yumi/teppo/kiba`).
- Badges d'unités : `u/<faction>-<type>-i.webp` (indigo, **côté 0**) et `-v.webp` (vermillon, **côté 1**). La variante suit l'index du côté, comme les couleurs 3D, et non `mySide`. Helpers JS : `badgeF(f,t,side)` et `badgeU(t,side)`.
- Pas de badge pour **Lance-bombes** (Mongols) ni **Lanceurs de haches** (Vikings) : ces deux unités gardent un disque de cire avec leur abréviation (Bom, Hac). Les Frondeurs baléares (Carthage) réutilisent le badge des frondeurs gaulois.
- Emblèmes de faction : `f/<faction>.webp` (helper `facImg(f)`) dans le choix de faction, le recrutement, les campagnes et le bandeau de bataille.
- Pictos de commandes : `i/<nom>.webp` (helper `PIC(nom)`) pour Tenir, Courir, Ralliement, Inspiration, l'ordre, les PV, le moral, les munitions, la vitesse, le son, « Commencer », et les sceaux victoire / défaite / attaque / paramètres.
- Le champ de bataille 3D n'affiche aucun picto : la lisibilité passe avant tout.

## Figurines 3D statiques (dans `assets/figs/`, intégrées le 6 déc. 2026 ; secours seulement depuis le 9 déc.)
- Source : 42 GLB détaillés (16 000 à 56 000 triangles, statiques, version indigo seulement). Conversion par `figs.py` (hors dépôt) : socle retiré, allègement pièce par pièce, couleurs par sommet (sRGB) et masque `TEAM_COLOR`.
- Deux niveaux de détail par unité : `<faction>-<type>.bin` (proche, environ 1 900 à 6 200 triangles) et `-lo.bin` (lointain, environ 700 à 1 500). `figs.json` donne le nombre de sommets et d'index.
- Affichage : `figPrepare()` (appelé par `applyFactions`) télécharge les fichiers en parallèle et crée un maillage instancié par (faction, type, côté, niveau). `drawSoldiers()` choisit le niveau selon la distance à la caméra (`FIG_NEAR`). La couleur d'équipe vient de `COL.side[côté]`, et les autres couleurs sont éclaircies par `FIG_GAIN`.
- Animation : les figurines sont statiques. Le jeu ajoute un balancement de marche et une fente au combat. Les vraies animations de membres n'existent que pour les soldats procéduraux.
- **Mode « Simple »** et fichiers absents : retour automatique aux soldats procéduraux d'origine. Le passage automatique en « Simple » quand le jeu ralentit reste actif.
- Les portraits (fiche, recrutement, Règles) sont regénérés avec les figurines dès qu'elles sont chargées.
- Débogage : `EBfig()` dans la console.

## Figurines Tripo animées (dans `assets/figs3/`, intégrées le 9 déc. 2026)
- Source : les 36 unités Tripo du prototype Godot (6 factions : Japon, Mongols, Rome, Vikings, Gaulois, Chevaliers), texturées, riggées et animées. Carthage (retirée pour l'instant) n'en a pas.
- Cuisson : `tools/web/bake_figs.py` (dépôt Godot, branche `godot`). Usage : `python3 bake_figs.py <dossier units> <sortie> [clés]`. Pour chaque unité : `<clé>.geo.bin` (2 niveaux : environ 2 600 et 950 triangles), `<clé>.anim.bin` (poses en demi-flottants), `<clé>.webp` (texture 512 px). `figs3.json` liste les clips `idle`, `run`, `melee` ou `shoot`, et `fall`.
- Affichage (`f3Prepare`, `f3Mat`, `f3Frame`) : texture d'animation lue dans le shader (WebGL2 requis, sinon retour aux anciennes figurines). Un maillage instancié par (unité, côté, niveau). Les figurines priment sur `assets/figs/` dès qu'elles sont chargées.
- Couleur d'équipe : la texture est éclaircie (`F3_GAIN`) puis teintée vers la couleur du côté, à luminance constante. Japon et Rome ont un **masque par teinte** (`F3_MASK`, dans le shader) : les étoffes bleues (Japon) ou rouges (Rome) prennent la couleur du côté à 92 %, le reste n'est que légèrement teinté (16 % et 28 %). Les autres factions (cuir, fer, laine brune : pas de couleur d'uniforme repérable automatiquement) gardent la teinte globale `F3_TEAM` (38 %) ; ne pas descendre sous ~30 % pour elles, c'est la seule différence entre deux armées miroir. Vrai masque d'équipe pour ces quatre factions : à peindre dans Tripo ou à la main.
- Les morts jouent le clip `fall` (accéléré à 1,3 s max) puis restent au sol (`F3.dead`, niveau lointain). Les anciennes capsules ne servent plus qu'en mode Simple.
- Débogage : `EBf3()` dans la console.
- Les piquiers chevaliers tiennent leur pique en travers au repos : c'est l'animation Tripo, identique dans la version Godot.

## Décors Tripo (dans `assets/decor3/`, intégrés le 9 déc. 2026)
- 10 modèles : `chene-1..3`, `sapin-1..2`, `buisson-1..2`, `rochers-1..2`, `muret-1`. Cuisson par `tools/web/bake_decor.py` (dépôt Godot) : base centrée, hauteur 1, texture WebP.
- `d3Load()` les charge au démarrage. `buildScenery()` les utilise s'ils sont prêts (sinon, anciens arbres géométriques) : sapins et chênes dans les forêts, buissons, un tiers des buissons remplacés par des rochers, murets le long de la route. Teintes par type dans `D3_TINT` ; neige : teinte éclaircie.

## Fichiers du kit (dans `assets/brand/`, en WebP)
| Fichier | Contenu | Usage prévu | Limites |
|---|---|---|---|
| `ib-logo-ecran-titre.webp` | Logo complet sur parchemin, 1920×1047 | Écran titre / chargement | Opaque |
| `ib-logo-menu.webp` | Logo détouré posé sur un parchemin découpé suivant son contour, transparent | Menu principal et intro (sur fond sombre) | Fabriqué à partir de `ib-logo-detoure.webp` : à refaire si le logo change |
| `ib-logo-detoure.webp` | Logo détouré (transparent) | Superposé sur fond **clair** (washi, parchemin) | Illisible sur fond sombre |
| `ib-sceau.webp` | Sceau de cire seul, transparent | Bouton principal, badge, tampon de validation d'ordre | Monogramme repeint en « IB » (Cinzel) le 10 déc. 2026 |
| `ib-icone-app.png` | Icône arrondie, transparente | Visuel promo | Pas pour le manifest |
| `icon-180.png`, `icon-192.png`, `icon-512.png` | Icône pleine, carrée, opaque | En place dans `icons/` | Monogramme repeint en « IB » le 10 déc. 2026. iOS arrondit lui-même les coins et garde l'ancienne icône tant que le jeu n'est pas réinstallé sur l'écran d'accueil |
| `ib-banniere-vide.webp` | Bannière bordeaux vierge, transparente | Fond de panneau UI : y écrire le texte en HTML/CSS | — |
| `ib-banniere-armee.png` | Bannière avec portrait + 3 emplacements, transparente | Maquette de panneau de régiment | Texte « THE GRAND QUILL » incrusté : à reconstruire à partir de `ib-banniere-vide.webp` |
| `ib-plume.webp` | Plume d'oie seule, transparente | Décor, illustration de l'outil « tracer un ordre » | — |
| `ib-curseur-plume-64.png` | Plume 64 px, pointe en haut à gauche | Curseur souris (desktop) / survol Pencil | Point actif ≈ (2, 2). Inutile au doigt ou au stylet sans survol |
| `ib-fond-scriptorium.webp` | Bureau de scribe avec carte et bannières, 1920×1047 | Fond du menu principal | Opaque |
| `ib-reference-effet-rune.webp` | Monogramme lumineux sur une carte | **Référence seulement** : effet de sélection à coder (CSS/canvas : lueur, particules d'encre et d'or) | Fond de carte incrusté, inutilisable tel quel |

## Défauts connus des images IA
- **Monogramme** : corrigé sur le sceau, les icônes du jeu et le sceau peint sur le fond du menu (`ib-fond-scriptorium.webp`), repeint en « IB », Cinzel, le 10 déc. 2026. Reste « LB » sur `ib-icone-app.png` (visuel promo) et `ib-banniere-armee.png`, non utilisés en jeu.
- **Textes inventés** : la carte de la bannière d'armée porte du faux texte (« Drweys »…). Ne pas l'utiliser comme carte de jeu.
- Le style héraldique est européen, alors que les campagnes sont aussi japonaises, gauloises ou carthaginoises.

## Règles d'intégration
1. Avant toute mise en ligne, lancer `python3 tools/release.py --test` : il ajoute les nouveaux fichiers au cache et incrémente `CACHE`. Sinon l'iPad garde l'ancienne version hors ligne.
2. Préférer le **WebP** (Safari iPadOS le gère). Garder les images d'UI sous ~600 Ko.
3. Interactions pensées **stylet / doigt d'abord** : pas d'effet qui dépend uniquement du survol.
4. Textes de l'UI en HTML/CSS, jamais incrustés dans les images.
5. Modifications modulaires, qui ne cassent pas le jeu existant (campagnes, bataille 3D, sauvegardes).

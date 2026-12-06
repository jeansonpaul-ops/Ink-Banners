# Ink & Banners — contexte projet et kit visuel

## Le jeu (état réel du dépôt)
- Jeu de stratégie **au stylet pour iPad**, livré en PWA (GitHub Pages : `jeansonpaul-ops/Ink-Banners`).
- Principe : on **trace les ordres de ses régiments au stylet** sur une carte peinte, puis la **bataille se joue en 3D** (three.js).
- Campagne au tour par tour + batailles en temps réel. Campagnes : Japon (Kyōto, invasions mongoles), guerre des Gaules, Hannibal, siège de Paris. Mode bataille libre (trésor, recrutement, météo).
- Fichiers : `index.html` (tout le jeu), `sw.js` (cache hors ligne, constante `CACHE`), `manifest.webmanifest`, `assets/`, `icons/`.
- Cible principale : iPad + Apple Pencil, Safari, installé sur l'écran d'accueil, **hors ligne**.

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

## Fichiers du kit (dans `assets/brand/`, en WebP)
| Fichier | Contenu | Usage prévu | Limites |
|---|---|---|---|
| `ib-logo-ecran-titre.webp` | Logo complet sur parchemin, 1920×1047 | Écran titre / chargement | Opaque |
| `ib-logo-detoure.webp` | Logo détouré (transparent) | Superposé sur fond **clair** (washi, parchemin) | Illisible sur fond sombre |
| `ib-sceau.webp` | Sceau de cire seul, transparent | Bouton principal, badge, tampon de validation d'ordre | Monogramme lu « LB » (voir défauts) |
| `ib-icone-app.png` | Icône arrondie, transparente | Visuel promo | Pas pour le manifest |
| `icon-180.png`, `icon-192.png`, `icon-512.png`, `icon-1024.png` | Icône pleine, carrée, opaque | En place dans `icons/` | iOS arrondit lui-même les coins |
| `ib-banniere-vide.webp` | Bannière bordeaux vierge, transparente | Fond de panneau UI : y écrire le texte en HTML/CSS | — |
| `ib-banniere-armee.png` | Bannière avec portrait + 3 emplacements, transparente | Maquette de panneau de régiment | Texte « THE GRAND QUILL » incrusté : à reconstruire à partir de `ib-banniere-vide.webp` |
| `ib-plume.webp` | Plume d'oie seule, transparente | Décor, illustration de l'outil « tracer un ordre » | — |
| `ib-curseur-plume-64.png` | Plume 64 px, pointe en haut à gauche | Curseur souris (desktop) / survol Pencil | Point actif ≈ (2, 2). Inutile au doigt ou au stylet sans survol |
| `ib-fond-scriptorium.webp` | Bureau de scribe avec carte et bannières, 1920×1047 | Fond du menu principal | Opaque |
| `ib-reference-effet-rune.webp` | Monogramme lumineux sur une carte | **Référence seulement** : effet de sélection à coder (CSS/canvas : lueur, particules d'encre et d'or) | Fond de carte incrusté, inutilisable tel quel |

## Défauts connus des images IA
- **Monogramme** : sur le sceau, l'icône et la bannière, « IB » se lit plutôt « LB ». Seul le logo a un « IB » lisible. À régénérer ou à masquer avant toute publication.
- **Textes inventés** : la carte de la bannière d'armée porte du faux texte (« Drweys »…). Ne pas l'utiliser comme carte de jeu.
- Le style héraldique est européen, alors que les campagnes sont aussi japonaises, gauloises ou carthaginoises.

## Règles d'intégration
1. Tout nouveau fichier dans `assets/brand/` doit être ajouté au tableau `FILES` de `sw.js`, **et la constante `CACHE` doit être incrémentée**. Sinon l'iPad garde l'ancienne version hors ligne.
2. Préférer le **WebP** (Safari iPadOS le gère). Garder les images d'UI sous ~600 Ko.
3. Interactions pensées **stylet / doigt d'abord** : pas d'effet qui dépend uniquement du survol.
4. Textes de l'UI en HTML/CSS, jamais incrustés dans les images.
5. Modifications modulaires, qui ne cassent pas le jeu existant (campagnes, bataille 3D, sauvegardes).

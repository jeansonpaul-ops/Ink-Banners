# Ink & Banners — prototype Godot 4.7

Prototype d'une bataille, pour comparer le rendu avec la version web (three.js).

## Contenu
- Choix des deux armées parmi les 7 factions, graphismes Élevés / Économie.
- Une bataille : terrain vallonné, herbe, bosquets, ciel, ombres, brouillard lointain.
- Figurines 3D des 42 unités (version allégée du jeu web, deux niveaux de détail), couleur d'équipe indigo / vermillon, bannières aux emblèmes de faction.
- Ordres comme dans le jeu web : tracer un chemin depuis un régiment, toucher un ennemi pour attaquer.
- Combat simplifié : mêlée, charge, flancs, tir à l'arc et à l'arquebuse, moral, déroute, aura du général. **Les règles ne sont pas encore identiques au jeu web.**
- Pas encore : campagne, mode en ligne, météo, sons, animations des figurines (modèles sans squelette).

## Commandes
| | Souris / clavier | Doigt / stylet |
|---|---|---|
| Ordre de marche | clic gauche sur un régiment, glisser | tracer depuis un régiment |
| Attaquer | sélectionner, puis cliquer sur un ennemi | idem au toucher |
| Déplacer la vue | glisser sur le sol, ZQSD, clic milieu | glisser sur le sol |
| Zoom | molette | pincer |
| Rotation | clic droit + glisser, A/E | deux doigts qui tournent |

## Arborescence
- `scenes/main.tscn` + `scripts/main.gd` : menu, interface de bataille, écran de fin.
- `scripts/battle.gd` : monde 3D, règles de combat, IA, saisie des ordres, tracés d'encre.
- `scripts/regiment.gd` : un régiment et le rendu de ses figurines (MultiMesh).
- `scripts/terrain.gd` : relief, sol, herbe, arbres, rochers.
- `scripts/cam_rig.gd`, `scripts/ui_kit.gd` (thème héraldique), `scripts/game_data.gd`.
- `data/units.json` : statistiques extraites telles quelles de `index.html`.
- `figs/*.res` : figurines converties ; `tools/build_figs.gd` refait la conversion depuis `assets/figs_src/*.bin`.

## Construire
- **Windows** : Projet → Exporter → « Windows ». Un seul `.exe`.
- **iPad** (sur Mac, avec Xcode) :
  1. Ouvrir le projet dans Godot 4.7.2 (même version), installer les modèles d'export.
  2. Projet → Exporter → « iOS » : saisir l'**App Store Team ID** (visible dans Xcode → Settings → Accounts, ou sur developer.apple.com). Laisser « Export Project Only » coché.
  3. Ouvrir le projet Xcode généré, brancher l'iPad, choisir l'équipe dans *Signing & Capabilities*, puis Run.
  Sans compte Apple Developer payant, l'app installée expire au bout de 7 jours.

## Tests automatiques (captures)
`godot --path . -- --shots [--quick] [--menu] [--input-test] [--fac=japon,rome] [--q=1]` : captures dans `/tmp/ink_shots`.

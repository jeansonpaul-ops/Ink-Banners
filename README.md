# Ink & Banners

Jeu de stratégie au stylet pour iPad : on trace les ordres de ses régiments sur une carte peinte, puis la bataille se joue en 3D.

**Jouer :** https://jeansonpaul-ops.github.io/Ink-Banners/

Sur iPad, ouvre le lien dans Safari, puis Partager → « Sur l'écran d'accueil » pour l'installer comme une appli. Il marche ensuite hors ligne.

- Campagnes : Japon (Kyōto, invasions mongoles), guerre des Gaules, Hannibal, siège de Paris
- Bataille libre : trésor de départ, recrutement de ton armée, météo au choix ou aléatoire
- Le mode en ligne ne fonctionne que depuis le lien Claude

## Crédits

- Cheval « Horse » par Quaternius, domaine public (CC0), via poly.pizza
- Éléphant « Elephant » par elkiotbear, Creative Commons Attribution (CC BY), via poly.pizza
- Moteur 3D three.js (MIT), textures ambientCG (CC0)
- Figurines animées et décors (arbres, buissons, rochers, murets) générés avec Tripo AI

## Avant chaque mise en ligne

```
python3 tools/release.py --test
```

Ce script régénère la liste du cache hors ligne (`sw.js`), incrémente la version du cache et le numéro affiché dans Règles & paramètres, puis lance le test de fumée (`tests/smoke.py`, Playwright). Le même test tourne sur GitHub à chaque envoi (onglet Actions).

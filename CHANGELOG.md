# Changelog

Toutes les évolutions notables de PDF Editor sont consignées ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et le
projet respecte le [versionnage sémantique](https://semver.org/lang/fr/) :
`MAJEUR.MINEUR.CORRECTIF` — majeur pour un changement incompatible, mineur pour
une nouvelle fonctionnalité, correctif pour une correction de bug.

Chaque version publiée a un tag git `vX.Y.Z` et une release GitHub ; la version
en production s'affiche dans la barre du bas de l'appli et dans « À propos ».

## [Non publié]

## [1.1.0] — 2026-12-12

### Ajouté
- Saisie du texte directement sur la page : un clic avec l'outil Texte ouvre
  un cadre à cet endroit, sans fenêtre, avec le rendu réel (police, taille,
  couleur). Une barre flottante règle la police, la taille, le gras et la
  couleur ; Entrée valide, Maj+Entrée passe à la ligne, Échap annule.
- Texte en gras, à l'écran comme dans le PDF exporté.
- Recliquer sur un texte existant avec l'outil Texte le modifie au lieu
  d'écrire un nouveau texte par-dessus (cadre bleu au survol). Idem pour les
  notes, champs de texte et listes déroulantes avec leur outil, et en
  double-cliquant un texte avec l'outil Sélection.

### Modifié
- Fenêtres de saisie des notes, champs et listes déroulantes redessinées,
  avec un titre propre à chaque usage ; une liste déroulante accepte un choix
  par ligne.

### Corrigé
- La taille du texte à l'écran suit maintenant le zoom, et le texte exporté
  dans le PDF tombe à la même position qu'à l'écran (retours à la ligne
  compris).

## [1.0.2] — 2026-12-12

### Corrigé
- Sur un long document, toute la fenêtre défilait (la liste des miniatures
  agrandissait la page) : la barre du haut, les outils et la page PDF
  restaient tout en haut, hors de vue. L'interface tient désormais dans la
  fenêtre et seuls les panneaux défilent.
- Une page plus haute ou plus large que la zone de lecture (zoom) était rognée
  en haut et à gauche, sans pouvoir y défiler.
- En changeant de page, la lecture reprend en haut de la nouvelle page au lieu
  de garder la position de défilement de la précédente.

## [1.0.1] — 2026-12-12

### Sécurité
- La politique de sécurité du contenu (CSP) est enfin envoyée avec la page.
  nginx ignorait les en-têtes de sécurité dans les blocs `location` qui
  définissent leurs propres en-têtes (dont celui qui sert `index.html`) : ils
  sont désormais regroupés dans `docker/security-headers.conf` et inclus
  partout.
- La CSP autorise `cdn.jsdelivr.net` dans `script-src` : l'OCR (tesseract.js)
  y charge son worker et son moteur ; sans cela il cesserait de fonctionner
  maintenant que la CSP s'applique. À retirer quand ces fichiers seront
  hébergés par l'appli.

## [1.0.0] — 2026-12-12

Première version officielle. Elle regroupe tout le travail depuis le début du
projet (mars 2026) et inaugure la nouvelle interface.

### Ajouté
- **Nouvelle interface de l'éditeur** :
  - barre du haut avec nom du fichier, nombre de pages et d'annotations,
    Annuler / Rétablir, menu « Outils du document » et bouton
    « Télécharger le PDF » ;
  - rail d'outils vertical groupé (Annoter, Signer, Formulaire, Protéger) avec
    des icônes SVG à la place des emojis ;
  - panneau « Propriétés » contextuel : consigne et réglages de l'outil actif,
    ou réglages de l'annotation sélectionnée (taille, couleurs, type de tampon,
    dupliquer, supprimer), avec la liste des annotations ;
  - barre d'état : navigation entre pages, zoom, badge « traitement 100 % local » ;
  - palette de commandes **⌘K** : accès à tous les outils et commandes, filtre
    insensible aux accents, recherche directe de texte dans le document.
- Numéro de version affiché dans l'appli (barre d'état et « À propos »).
- Fonctions d'édition : texte, signature (avec bibliothèque de signatures),
  dessin libre, surlignage, caviardage, image, tampons, notes adhésives, coches
  et champs de formulaire (texte, case, liste déroulante).
- Opérations sur le document : fusion (les fichiers DOCX, TXT et images sont convertis en PDF),
  division, rotation, recadrage, compression, filigrane, numérotation des pages,
  protection par mot de passe, OCR, export PNG / JPEG, impression, aperçu.
- Application installable (PWA) et utilisable hors ligne après une première
  visite.
- Déploiement Docker (nginx non privilégié, conteneur en lecture seule) derrière
  Caddy sur https://pdf.tutoriel.be.

### Modifié
- Le déploiement se fait uniquement sur le serveur (Docker + Caddy) ; GitHub
  Actions ne fait plus que la vérification (lint, tests, build).
- Le script de déploiement affiche la version déployée et étiquette l'image
  Docker avec le tag de version.
- Découpage du bundle : 886 Ko → 386 Ko gzip au chargement initial.

### Corrigé
- Le dessin à main levée ne couvre plus toute la page et ne bloque plus les
  clics sur les autres éléments.
- Déplacer ou redimensionner une annotation crée une seule étape d'annulation
  par geste ; le redimensionnement ne s'emballe plus.
- Les raccourcis clavier sont ignorés pendant la saisie dans un champ
  (Retour arrière ne supprime plus l'annotation sélectionnée) ;
  ⌘⇧Z (rétablir) fonctionne.
- Plantages mémoire sur les gros PDF ; type MIME du worker pdf.js ; en-tête CSP
  sur plusieurs lignes qui cassait le proxy.

### Sécurité
- Dépendances mises à jour : 25 avis de sécurité corrigés (vite, vitest,
  rollup, sharp, undici, cross-spawn, @xmldom/xmldom…).
- `pdfjs-dist` maintenu en 5.5 : les versions 5.6.83 à 6.2.107 sont touchées
  par CVE-2026-16633 (exécution de JavaScript à l'ouverture d'un PDF piégé).
- Image nginx passée de 1.27 (plus maintenue) à 1.30.

### Supprimé
- Publication sur GitHub Pages (doublon du déploiement serveur).
- Ancien bandeau « PDF Editor » au-dessus de l'éditeur, remplacé par la barre
  du haut.

### Problèmes connus
- L'en-tête Content-Security-Policy défini dans nginx n'est pas envoyé avec la
  page HTML : nginx ignore les `add_header` du serveur dans les blocs
  `location` qui définissent les leurs (corrigé en 1.0.1).
- Avis de sécurité modérés restants sur `glob` / `minimatch`, utilisés
  uniquement au build par `workbox-build`.
- L'OCR télécharge son moteur et ses données de langue depuis des CDN tiers.

[Non publié]: https://github.com/aahmds/pdf_editor/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/aahmds/pdf_editor/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/aahmds/pdf_editor/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/aahmds/pdf_editor/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/aahmds/pdf_editor/releases/tag/v1.0.0

# my_portfolio_page

Portfolio de Maxime Bernier (Lito), développeur Full Stack en formation à la Holberton School.

En ligne : https://litoxam.github.io/my_portfolio_page/

## Le principe

Une seule scène, sans menu : la photo et le titre au centre, et des formes géométriques
qui tournent autour sur une orbite en forme de O (comme le logo). Chaque forme ouvre une
partie du portfolio : elle grandit jusqu'à remplir l'écran.

| Forme | Partie |
|-------|--------|
| Hexagone | À propos |
| Carré pastel | meloDrop |
| Losange | Projets de formation |
| Carrés empilés | Stack |
| Triangle orange | Contact |
| Feuille à coin plié | CV |
| Petit carré orange | Ma chanson préférée (YouTube) |

Chaque partie a son adresse (`#apropos`, `#melodrop`, `#projets`, `#stack`, `#contact`, `#cv`) :
un lien comme `.../my_portfolio_page/#contact` ouvre directement le contact.
On revient aux formes avec la croix, la touche Échap ou le bouton retour du navigateur.

## Contenu

- `index.html` : la scène et les panneaux
- `css/style.css` : tous les styles, rangés par partie
- `js/main.js` : orbite des formes, fond animé, zoom, formulaire de contact
- `assets/img/` : photos et captures (WebP)
- `assets/fonts/archivo.woff2` : police Archivo, hébergée avec le site
- `about.html`, `projects.html`, `stack.html` : redirigent les anciens liens vers la bonne forme

## Formulaire de contact

GitHub Pages ne fait tourner aucun serveur. Le formulaire prépare donc l'e-mail
et l'ouvre dans la messagerie du visiteur (lien `mailto:`).

## Accessibilité

- Les formes sont de vrais liens : on peut les parcourir avec Tab et les ouvrir avec Entrée.
- Si le système demande moins d'animations, les formes restent immobiles et s'ouvrent sans zoom.
- Sans JavaScript, tout s'affiche en une page classique.

## Lancer en local

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000
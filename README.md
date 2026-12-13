# my_portfolio_page

Portfolio de Maxime Bernier (Lito), développeur Full Stack en formation à la Holberton School.

En ligne : https://litoxam.github.io/my_portfolio_page/

## Contenu

- `index.html` : la page unique (accueil, à propos, projets, stack, contact)
- `css/style.css` : tous les styles, rangés par section
- `js/main.js` : menu mobile, lien actif dans le menu, formulaire de contact
- `assets/img/` : photos et captures (WebP)
- `assets/fonts/archivo.woff2` : police Archivo, hébergée avec le site
- `about.html`, `projects.html`, `stack.html` : redirigent les anciens liens vers la bonne section

## Formulaire de contact

GitHub Pages ne fait tourner aucun serveur. Le formulaire prépare donc l'e-mail
et l'ouvre dans la messagerie du visiteur (lien `mailto:`).

## Lancer en local

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000

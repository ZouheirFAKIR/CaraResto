CaraResto V5 — remplacement frontend uniquement.
Extraire directement dans frontend, conserver votre .env. npm install puis npm run dev.
Les cartes utilisent des illustrations SVG de catégorie, pas des photos réelles.
App.jsx contient des commentaires PAGE pour Ctrl+F.

## Déploiement
Configurer VITE_API_URL avec l’URL publique du backend suivie de /api. Sur Vercel, utiliser Vite, npm run build et dist. Ne pas publier les fichiers .env. Les images sont illustratives.

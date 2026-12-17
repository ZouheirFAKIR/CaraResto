# Cara'Resto – application web (groupe 3)

Application de location de caravanes de restauration : **React** (frontend), **Node.js avec Express** (backend), **MySQL** (base de données).

Le code ne garde que les pages décrites dans nos cahiers des charges. Les noms des pages, des fichiers et des routes sont en français.

---

## 1. Organisation des dossiers

```
cararesto/
├── database/
│   ├── cararesto.sql          crée la base et toutes les tables (un seul fichier)
│   └── donnees-de-test.sql    caravanes, prix, comptes de test
├── backend/                   le serveur (API)
│   ├── server.js              démarre le serveur
│   ├── app.js                 une adresse de l'API = un fichier de routes
│   ├── config/db.js           connexion à MySQL
│   ├── routes/                la route dit QUI répond
│   ├── controllers/           le contrôleur FAIT le travail (vérifications + requêtes SQL)
│   ├── middleware/            vérifie la connexion et le rôle (client, administrateur)
│   ├── services/              règles de calcul, e-mails, transactions
│   ├── tests/                 tests automatiques (npm test)
│   └── scripts/scenario-api.js  parcours complet de l'API (npm run scenario)
└── frontend/                  les pages (React)
    └── src/
        ├── App.jsx            la liste des pages et de leurs adresses
        ├── api.js             toutes les pages appellent le serveur par cette fonction
        ├── config.js          coordonnées de contact, tailles, catégories
        ├── composants/        ce qui est partagé : Header, Footer, carte de caravane, formulaires
        └── pages/             une page = un fichier
```

**Le chemin d'une demande** : page React → `api.js` → `app.js` → fichier de `routes/` → `controllers/` → MySQL → réponse JSON → affichage sur la page.

---

## 2. Qui explique quoi

| Membre | Pages (frontend/src/pages) | Serveur (backend) |
| --- | --- | --- |
| Ornella | `Accueil.jsx`, `Contact.jsx` ; `App.jsx` (liste des pages, déconnexion) | `contactController.js` ; fonction `deconnexion` de `authController.js` |
| Zouheir | `APropos.jsx`, `MonProfil.jsx` ; `composants/EnTete.jsx` (Header), `composants/PiedDePage.jsx` (Footer) | `database/` ; `config/db.js`, `app.js`, `server.js` ; modification d'une réservation (`apercuModification`, `modifierReservation`) |
| Khadija | `Catalogue.jsx`, `MesReservations.jsx` ; `composants/CarteCaravane.jsx` ; onglet Caravanes du back office | `caravaneController.js`, `categorieController.js`, `zoneController.js` ; `creerReservation`, `mesReservations`, `verifierDisponibilite`, `devis` |
| Fati | `ReservationPaiement.jsx` | `paiementController.js`, `promoController.js`, `optionController.js` ; `services/regles.js` (total, échéancier) |
| Zakaria | `SupportAssistance.jsx` (avec les questions fréquentes), `Administration.jsx` | `assistanceController.js` |
| Charlotte | `Confidentialite.jsx` ; onglet Société du back office | `societeController.js` ; `services/conservation.js` ; tests (`tests/`, `scripts/scenario-api.js`) |
| Aboubakar | `Connexion.jsx`, `CreerCompte.jsx`, `MotDePasseOublie.jsx` | `authController.js`, `resetController.js`, `adminController.js`, `middleware/authMiddleware.js`, `services/email.js`, `services/validation.js` ; `annulerReservation`, `validerRemboursement` |

Fichiers partagés que tout le monde doit savoir expliquer en une phrase :
- `composants/commun.jsx` : formulaires, messages d'erreur, chargement des données ;
- `services/transaction.js` : la fonction `action` ouvre une transaction et annule tout (`rollback`) si une étape échoue.

---

## 3. Installation (une seule fois)

Outils : Node.js 22, MySQL 8 (ou MariaDB, par exemple avec XAMPP), Visual Studio Code.

**Base de données** (dans un terminal, ou avec phpMyAdmin > Importer, dans cet ordre) :
```
mysql -u root -p < database/cararesto.sql
mysql -u root -p < database/donnees-de-test.sql
```
`cararesto.sql` supprime et recrée la base : relancer ces deux commandes remet la base à zéro.

**Serveur** :
```
cd backend
copier .env.example en .env, puis remplir DB_PASSWORD et JWT_SECRET
npm install
npm run dev            -> http://localhost:5000/api
```

**Pages** (dans un deuxième terminal) :
```
cd frontend
npm install
npm run dev            -> http://localhost:5173
```

### Comptes de test

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| Administrateur | admin@cararesto.ma | Admin@2026 |
| Client | client@cararesto.ma | Client@2026 |
| Technicien | technicien@cararesto.ma | Technicien@2026 |

Code promo de test : `BIENVENUE10` (10 %). Les e-mails ne sont pas envoyés : ils s'affichent dans le terminal du serveur (par exemple le lien « Mot de passe oublié »). Le paiement est **simulé** : aucune carte n'est demandée ni enregistrée.

---

## 4. Tests

| Commande | Où | Ce qu'elle vérifie |
| --- | --- | --- |
| `npm test` | backend | Règles de calcul (jours, total, remise, échéancier), mots de passe, e-mail, téléphone, accès refusé |
| `npm run scenario` | backend, serveur lancé | Parcours complet par l'API : 44 vérifications, de la création de compte au remboursement validé par l'administrateur |
| `npm test` | frontend | Appel à l'API et affichage des erreurs sous le bon champ |

Ces tests ont tous réussi le 16 décembre 2026 sur une base neuve. Le parcours a aussi été fait dans le navigateur, page par page.

---

## 5. Pages de l'application

| Adresse | Page | Cahier des charges |
| --- | --- | --- |
| `/` | Accueil | Ornella |
| `/contact` | Contact | Ornella |
| `/a-propos` | À propos | Zouheir |
| `/catalogue` | Nos caravanes | Khadija |
| `/reservation/:idCaravane` | Réservation et paiement | Fati |
| `/assistance` | Support et assistance (questions fréquentes : `/assistance#questions-frequentes`) | Zakaria |
| `/confidentialite` | Politique de confidentialité | Charlotte |
| `/connexion`, `/inscription`, `/mot-de-passe-oublie`, `/reinitialisation` | Connexion, Créer un compte, Mot de passe oublié (2 écrans) | Aboubakar |
| `/mes-reservations`, `/mon-profil` | Menu du prénom dans le header | Zouheir (menu), Khadija, Fati, Aboubakar |
| `/administration` | Back office | Khadija, Zakaria, Aboubakar, Charlotte |

Une adresse inconnue renvoie à l'accueil.

---

## 6. Ce qui a changé par rapport à la version précédente

- **Pages retirées** (pas d'interface dans nos cahiers des charges) : Mentions légales, Conditions de location, fiche détaillée d'une caravane, page « introuvable ».
  - Les conditions de location sont maintenant affichées directement à l'étape 4 « Paiement », au-dessus de la case « J'accepte les conditions de location » (règle RG9 de Fati).
  - Sur l'accueil, un clic sur une caravane ouvre le catalogue filtré sur sa catégorie.
- **Back office réduit** aux écrans de nos cahiers des charges : Caravanes, Demandes d'assistance, Remboursements, Comptes, Suivi des connexions, Réinitialisations, Société. Onglets retirés : Tarifs, Équipements, Options, Codes promo, Sponsors, Réservations, Paiements, Commissions, Demandes de contact.
- **Base de données** : 4 fichiers SQL remplacés par `cararesto.sql` (lisible, commenté) et `donnees-de-test.sql` (avec des comptes de test). Deux colonnes inutilisées retirées (`tentatives`, `bloqueJusqua`).
- **Noms en français** : fichiers des pages, composants (`Champ`, `Message`, `useFormulaire`…), fonctions du serveur (`creerReservation`, `annulerReservation`…) et routes de l'API (`/api/auth/inscription`, `/api/auth/connexion`, `/api/administration`…).
- **Code mis en forme** avec Prettier : plus de lignes très longues.
- Le fichier `.env` n'est plus fourni : chacun crée le sien à partir de `.env.example`.

---

## 7. À compléter ou à décider par le groupe

- **Documents à mettre à jour** :
  - footer de Zouheir : retirer « Mentions légales » et « Conditions de location » ;
  - Charlotte : retirer la phrase qui annonce une page « Mentions légales » séparée ;
  - Ornella : « un clic ouvre la fiche de la caravane » devient « un clic ouvre le catalogue » ;
  - plan de développement : MySQL avec `mysql2` (et non Sequelize), et les nouveaux noms de routes.
- **Valeurs absentes de nos documents** (valeurs de test pour l'instant) :
  - prix des 3 options : `donnees-de-test.sql` ;
  - taux de commission du sponsor : `COMMISSION_RATE` dans `.env` ;
  - téléphone, WhatsApp, e-mail, numéro d'urgence : `frontend/src/config.js` ;
  - ville de lancement : `donnees-de-test.sql` ;
  - informations de la société : back office, onglet Société.
- **Avant la mise en ligne** : changer les mots de passe des comptes de test, et la valeur de `JWT_SECRET`.

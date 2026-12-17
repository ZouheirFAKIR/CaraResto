// Comptes et connexion (Aboubakar) ; déconnexion (Ornella)
// Adresse de base : /api/auth
const router = require("express").Router();
const { inscription, connexion, profil, deconnexion } = require("../controllers/authController");
const { motDePasseOublie, reinitialiser } = require("../controllers/resetController");
const { verifierConnexion } = require("../middleware/authMiddleware");

router.post("/inscription", inscription); // Créer un compte
router.post("/connexion", connexion); // Se connecter
router.get("/moi", verifierConnexion, profil); // Qui est connecté ?
router.post("/deconnexion", verifierConnexion, deconnexion); // Se déconnecter
router.post("/mot-de-passe-oublie", motDePasseOublie); // Écran 1 : demander le lien
router.post("/reinitialisation", reinitialiser); // Écran 2 : choisir le nouveau mot de passe

module.exports = router;

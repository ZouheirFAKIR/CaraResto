// Back office : comptes, connexions, réinitialisations (Aboubakar) ; informations de la société (Charlotte)
// Adresse de base : /api/administration
const router = require("express").Router();
const c = require("../controllers/adminController");
const societe = require("../controllers/societeController");
const { verifierConnexion, verifierRole } = require("../middleware/authMiddleware");

const administrateur = [verifierConnexion, verifierRole("administrateur")];

router.get("/connexions", ...administrateur, c.connexions); // Suivi des connexions
router.get("/comptes", ...administrateur, c.comptes);
router.patch("/comptes/:id/statut", ...administrateur, c.changerStatut); // Suspendre, réactiver, supprimer
router.post("/comptes/:id/debloquer", ...administrateur, c.debloquer);
router.post("/comptes/:id/fermer-sessions", ...administrateur, c.fermerSessions);
router.get("/reinitialisations", ...administrateur, c.reinitialisations);
router.put("/societe", ...administrateur, societe.modifier); // Informations de la page Confidentialité

module.exports = router;

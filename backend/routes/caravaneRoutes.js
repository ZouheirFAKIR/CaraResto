// Catalogue « Nos caravanes » et gestion des caravanes dans le back office (Khadija)
// Adresse de base : /api/caravanes
const router = require("express").Router();
const c = require("../controllers/caravaneController");
const { verifierConnexion, verifierRole } = require("../middleware/authMiddleware");

const administrateur = [verifierConnexion, verifierRole("administrateur")];

router.get("/", c.listerCaravanes); // Catalogue filtré (seulement les caravanes disponibles)
router.get("/administration", ...administrateur, c.listerToutesLesCaravanes); // Back office : toutes les caravanes
router.get("/:id", c.lireCaravane); // Une caravane (nom et prix sur la page Réservation)
router.post("/", ...administrateur, c.ajouterCaravane);
router.put("/:id", ...administrateur, c.modifierCaravane);
router.delete("/:id", ...administrateur, c.retirerCaravane); // passe la caravane « En maintenance »

module.exports = router;

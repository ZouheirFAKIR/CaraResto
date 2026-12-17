// Support et assistance (Zakaria)
// Adresse de base : /api/assistance
const router = require("express").Router();
const c = require("../controllers/assistanceController");
const { verifierConnexion, connexionFacultative, verifierRole } = require("../middleware/authMiddleware");

router.post("/", connexionFacultative, c.creer); // Formulaire « Écrivez-nous » (visiteur ou client)
router.get("/", verifierConnexion, verifierRole("client", "administrateur", "technicien"), c.liste);
router.patch("/:id/affecter", verifierConnexion, verifierRole("administrateur"), c.affecter); // Affecter à un technicien
router.patch("/:id/cloturer", verifierConnexion, verifierRole("administrateur", "technicien"), c.cloturer);

module.exports = router;

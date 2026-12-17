// Paiement simulé en 1, 2 ou 3 fois (Fati) ; validation des remboursements (Aboubakar)
// Adresse de base : /api/paiements
const router = require("express").Router();
const c = require("../controllers/paiementController");
const { verifierConnexion, verifierRole } = require("../middleware/authMiddleware");

const client = [verifierConnexion, verifierRole("client")];
const administrateur = [verifierConnexion, verifierRole("administrateur")];

router.post("/", ...client, c.payer); // « Confirmer et payer »
router.get("/mes-paiements", ...client, c.mesPaiements); // Mes échéances
router.post("/echeances/:id", ...client, c.payerEcheance); // Payer une échéance restante
router.get("/remboursements", ...administrateur, c.listeRemboursements);
router.patch("/:id/remboursement", ...administrateur, c.validerRemboursement);

module.exports = router;

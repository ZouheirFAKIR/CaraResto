// Options de la page Réservation et paiement (Fati) :
// livraison et installation, groupe électrogène, assurance renforcée
// Adresse de base : /api/options
const router = require("express").Router();
const { listerOptions } = require("../controllers/optionController");

router.get("/", listerOptions);

module.exports = router;

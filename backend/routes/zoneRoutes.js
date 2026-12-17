// Zones pour les filtres du catalogue et la page Réservation (Khadija)
// Adresse de base : /api/zones
const router = require("express").Router();
const { listerZones } = require("../controllers/zoneController");

router.get("/", listerZones);

module.exports = router;

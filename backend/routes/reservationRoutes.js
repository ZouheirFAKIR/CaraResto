// Réservation (Khadija), modification (Zouheir), annulation (Aboubakar)
// Adresse de base : /api/reservations
const router = require("express").Router();
const c = require("../controllers/reservationController");
const { verifierConnexion, verifierRole } = require("../middleware/authMiddleware");

const client = [verifierConnexion, verifierRole("client")];

router.get("/disponibilite", c.verifierDisponibilite); // La caravane est-elle libre à ces dates ?
router.post("/devis", c.devis); // Récapitulatif : prix calculé par le serveur
router.post("/", ...client, c.creerReservation); // Réservation « en attente », caravane bloquée 30 minutes
router.get("/mes-reservations", ...client, c.mesReservations);
router.post("/:id/modification/apercu", ...client, c.apercuModification); // Ancien prix / nouveau prix
router.put("/:id", ...client, c.modifierReservation);
router.post("/:id/annulation", ...client, c.annulerReservation);

module.exports = router;

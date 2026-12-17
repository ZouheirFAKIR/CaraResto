// Code promo de la page Réservation et paiement (Fati)
// Adresse de base : /api/codes-promo
const router = require("express").Router();
const { verifier } = require("../controllers/promoController");

router.get("/verifier/:code", verifier); // Bouton « Appliquer »

module.exports = router;

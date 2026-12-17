// Page Contact (Ornella)
// Adresse de base : /api/contact
const router = require("express").Router();
const { creer } = require("../controllers/contactController");

router.post("/", creer); // « Envoyer mon message »

module.exports = router;

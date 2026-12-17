// Catégories pour les filtres du catalogue (Khadija)
// Adresse de base : /api/categories
const router = require("express").Router();
const { listerCategories } = require("../controllers/categorieController");

router.get("/", listerCategories);

module.exports = router;

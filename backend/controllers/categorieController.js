const db = require("../config/db");

async function getAllCategories(req, res) {
    try {
        const [categories] = await db.query(
            "SELECT * FROM categorie WHERE actif = TRUE"
        );

        res.status(200).json(categories);
    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

module.exports = { getAllCategories };

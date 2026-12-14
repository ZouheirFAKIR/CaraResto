const db = require("../config/db");

async function getAllZones(req, res) {
    try {
        const [zones] = await db.query(
            "SELECT * FROM zone"
        );

        res.status(200).json(zones);
    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

module.exports = { getAllZones };

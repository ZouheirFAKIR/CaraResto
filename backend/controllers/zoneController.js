const db = require("../config/db");

async function listerZones(req, res) {
    try {
        const [zones] = await db.query("SELECT * FROM zone");

        res.status(200).json(zones);
    } catch (error) {
        res.status(500).json({
            message: "Un problème est survenu. Réessayez."
        });
    }
}

module.exports = { listerZones };

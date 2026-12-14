const db = require("../config/db");

// Liste des equipements
async function getAllEquipements(req, res) {
    try {
        const [equipements] = await db.query(
            "SELECT * FROM equipement"
        );

        res.json(equipements);

    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

// Ajouter un equipement
async function createEquipement(req, res) {
    try {
        const { nom, description } = req.body;

        if (typeof nom !== "string" || !nom.trim()) {
            return res.status(400).json({
                message: "Nom obligatoire"
            });
        }

        const [result] = await db.query(`
            INSERT INTO equipement (nom, description)
            VALUES (?, ?)
        `, [nom.trim(), description || null]);

        res.status(201).json({
            message: "Equipement ajoute",
            idEquipement: result.insertId
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

// Modifier un equipement
async function updateEquipement(req, res) {
    try {
        const { id } = req.params;
        const { nom, description } = req.body;

        if (typeof nom !== "string" || !nom.trim()) {
            return res.status(400).json({
                message: "Nom obligatoire"
            });
        }

        const [result] = await db.query(`
            UPDATE equipement
            SET nom = ?, description = ?
            WHERE idEquipement = ?
        `, [nom.trim(), description || null, id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Equipement introuvable"
            });
        }

        res.json({
            message: "Equipement modifie"
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

// Supprimer un equipement
async function deleteEquipement(req, res) {
    try {
        const [result] = await db.query(`
            DELETE FROM equipement
            WHERE idEquipement = ?
        `, [req.params.id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Equipement introuvable"
            });
        }

        res.json({
            message: "Equipement supprime"
        });

    } catch (error) {
        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                message: "Equipement utilise par une caravane"
            });
        }

        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

module.exports = {
    getAllEquipements,
    createEquipement,
    updateEquipement,
    deleteEquipement
};

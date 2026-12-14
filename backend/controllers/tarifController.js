const db = require("../config/db");

// Liste des tarifs
async function getAllTarifs(req, res) {
    try {
        const [tarifs] = await db.query(`
            SELECT t.*, c.nom AS caravane
            FROM tarif t
            JOIN caravane c
                ON t.idCaravane = c.idCaravane
            WHERE t.actif = TRUE
        `);

        res.status(200).json(tarifs);
    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

// Ajouter un tarif
async function createTarif(req, res) {
    try {
        const {
            prixJournalier,
            dateDebutValidite,
            dateFinValidite,
            idCaravane
        } = req.body;

        if (!Number.isFinite(prixJournalier) ||
            prixJournalier <= 0 ||
            !dateDebutValidite ||
            !idCaravane) {
            return res.status(400).json({
                message: "Donnees invalides"
            });
        }

        if (dateFinValidite &&
            dateFinValidite < dateDebutValidite) {
            return res.status(400).json({
                message: "Dates invalides"
            });
        }

        const [result] = await db.query(`
            INSERT INTO tarif
            (prixJournalier, dateDebutValidite,
             dateFinValidite, idCaravane)
            VALUES (?, ?, ?, ?)
        `, [
            prixJournalier,
            dateDebutValidite,
            dateFinValidite || null,
            idCaravane
        ]);

        res.status(201).json({
            message: "Tarif ajoute",
            idTarif: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_NO_REFERENCED_ROW_2" ||
            error.code === "ER_TRUNCATED_WRONG_VALUE" ||
            error.code === "ER_CHECK_CONSTRAINT_VIOLATED" ||
            error.errno === 4025) {
            return res.status(400).json({
                message: "Donnees invalides"
            });
        }

        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

// Modifier un tarif
async function updateTarif(req, res) {
    try {
        const { id } = req.params;

        const {
            prixJournalier,
            dateDebutValidite,
            dateFinValidite
        } = req.body;

        if (!Number.isFinite(prixJournalier) ||
            prixJournalier <= 0 ||
            !dateDebutValidite ||
            (dateFinValidite &&
             dateFinValidite < dateDebutValidite)) {
            return res.status(400).json({
                message: "Donnees invalides"
            });
        }

        const [result] = await db.query(`
            UPDATE tarif
            SET prixJournalier = ?,
                dateDebutValidite = ?,
                dateFinValidite = ?
            WHERE idTarif = ?
        `, [
            prixJournalier,
            dateDebutValidite,
            dateFinValidite || null,
            id
        ]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Tarif introuvable"
            });
        }

        res.status(200).json({
            message: "Tarif modifie"
        });

    } catch (error) {
        if (error.code === "ER_TRUNCATED_WRONG_VALUE" ||
            error.code === "ER_CHECK_CONSTRAINT_VIOLATED" ||
            error.errno === 4025) {
            return res.status(400).json({
                message: "Donnees invalides"
            });
        }

        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

// Desactiver un tarif
async function deleteTarif(req, res) {
    try {
        const { id } = req.params;

        const [result] = await db.query(`
            UPDATE tarif
            SET actif = FALSE
            WHERE idTarif = ?
        `, [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Tarif introuvable"
            });
        }

        res.status(200).json({
            message: "Tarif desactive"
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

module.exports = {
    getAllTarifs,
    createTarif,
    updateTarif,
    deleteTarif
};

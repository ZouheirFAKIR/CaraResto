const db = require("../config/db");

const catalogueQuery = `
    SELECT
        c.*,
        cat.nom AS categorie,
        z.nom AS zone,
        z.ville,
        t.prixJournalier
    FROM caravane c
    JOIN categorie cat
        ON c.idCategorie = cat.idCategorie
    JOIN zone z
        ON c.idZone = z.idZone
    LEFT JOIN tarif t
        ON t.idTarif = (
            SELECT idTarif
            FROM tarif
            WHERE idCaravane = c.idCaravane
            AND actif = TRUE
            AND dateDebutValidite <= CURDATE()
            AND (
                dateFinValidite IS NULL
                OR dateFinValidite >= CURDATE()
            )
            ORDER BY dateDebutValidite DESC, idTarif DESC
            LIMIT 1
        )
`;

async function getAllCaravanes(req, res) {
    try {
        const [caravanes] = await db.query(catalogueQuery);

        res.status(200).json(caravanes);
    } catch (error) {
        console.error("Erreur MySQL:", error.code, error.message);

        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

async function getCaravaneById(req, res) {
    try {
        const { id } = req.params;

        const [caravanes] = await db.query(
            catalogueQuery + " WHERE c.idCaravane = ?",
            [id]
        );

        if (caravanes.length === 0) {
            return res.status(404).json({
                message: "Caravane introuvable"
            });
        }

        res.status(200).json(caravanes[0]);
    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}


async function getEquipementsByCaravane(req, res) {
    try {
        const { id } = req.params;

        const [caravanes] = await db.query(
            "SELECT idCaravane FROM caravane WHERE idCaravane = ?",
            [id]
        );

        if (caravanes.length === 0) {
            return res.status(404).json({
                message: "Caravane introuvable"
            });
        }

        const [equipements] = await db.query(`
            SELECT
                e.idEquipement,
                e.nom,
                e.description,
                ce.quantite
            FROM equipement e
            JOIN caravane_equipement ce
                ON e.idEquipement = ce.idEquipement
            WHERE ce.idCaravane = ?
        `, [id]);

        res.status(200).json(equipements);

    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

async function createCaravane(req, res) {
    try {
        const {
            nom,
            description,
            immatriculation,
            capacite,
            idCategorie,
            idZone
        } = req.body;

        if (!nom || !immatriculation ||
            !idCategorie || !idZone ||
            !Number.isInteger(capacite) || capacite <= 0) {
            return res.status(400).json({
                message: "Donnees invalides"
            });
        }

        const [result] = await db.query(`
            INSERT INTO caravane
            (nom, description, immatriculation,
             capacite, idCategorie, idZone)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            nom,
            description || null,
            immatriculation,
            capacite,
            idCategorie,
            idZone
        ]);

        res.status(201).json({
            message: "Caravane ajoutee",
            idCaravane: result.insertId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Immatriculation deja utilisee"
            });
        }

        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(400).json({
                message: "Categorie ou zone invalide"
            });
        }

        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

async function updateCaravane(req, res) {
    try {
        const { id } = req.params;

        const {
            nom,
            description,
            immatriculation,
            statut,
            capacite,
            idCategorie,
            idZone
        } = req.body;

        if (!nom || !immatriculation ||
            !idCategorie || !idZone ||
            !Number.isInteger(capacite) || capacite <= 0) {
            return res.status(400).json({
                message: "Donnees invalides"
            });
        }

        const statuts = [
            "disponible",
            "maintenance",
            "indisponible"
        ];

        if (!statuts.includes(statut)) {
            return res.status(400).json({
                message: "Statut invalide"
            });
        }

        const [result] = await db.query(`
            UPDATE caravane
            SET nom = ?,
                description = ?,
                immatriculation = ?,
                statut = ?,
                capacite = ?,
                idCategorie = ?,
                idZone = ?
            WHERE idCaravane = ?
        `, [
            nom,
            description || null,
            immatriculation,
            statut,
            capacite,
            idCategorie,
            idZone,
            id
        ]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Caravane introuvable"
            });
        }

        res.status(200).json({
            message: "Caravane modifiee"
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Immatriculation deja utilisee"
            });
        }

        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(400).json({
                message: "Categorie ou zone invalide"
            });
        }

        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

async function deleteCaravane(req, res) {
    try {
        const { id } = req.params;

        const [result] = await db.query(`
            UPDATE caravane
            SET statut = 'indisponible'
            WHERE idCaravane = ?
        `, [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Caravane introuvable"
            });
        }

        res.status(200).json({
            message: "Caravane desactivee"
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

// Affecter un equipement a une caravane
async function assignEquipement(req, res) {
    try {
        const { id } = req.params;
        const { idEquipement, quantite } = req.body;

        if (!Number.isInteger(idEquipement) ||
            idEquipement <= 0 ||
            !Number.isInteger(quantite) ||
            quantite <= 0) {
            return res.status(400).json({
                message: "Donnees invalides"
            });
        }

        await db.query(`
            INSERT INTO caravane_equipement
            (idCaravane, idEquipement, quantite)
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE quantite = ?
        `, [id, idEquipement, quantite, quantite]);

        res.status(200).json({
            message: "Equipement affecte"
        });

    } catch (error) {
        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(404).json({
                message: "Caravane ou equipement introuvable"
            });
        }

        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

// Retirer un equipement d'une caravane
async function removeEquipement(req, res) {
    try {
        const { id, idEquipement } = req.params;

        const [result] = await db.query(`
            DELETE FROM caravane_equipement
            WHERE idCaravane = ?
            AND idEquipement = ?
        `, [id, idEquipement]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Affectation introuvable"
            });
        }

        res.json({
            message: "Equipement retire"
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

module.exports = {
    getAllCaravanes,
    getCaravaneById,
    getEquipementsByCaravane,
    createCaravane,
    updateCaravane,
    deleteCaravane,
    assignEquipement,
    removeEquipement
};

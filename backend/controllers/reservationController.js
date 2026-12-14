const db = require("../config/db");
const { aujourdHui, remise } = require('../services/regles');
const { action, erreur } = require('../services/transaction');
function dateValide(date) {
    if (typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }
    const d = new Date(date);
    return !isNaN(d.getTime()) &&
        d.toISOString().slice(0, 10) === date;
}
function datesValides(dateDebut, dateFin) {
    const dateActuelle = aujourdHui();
    return dateValide(dateDebut) &&
        dateValide(dateFin) &&
        dateDebut >= dateActuelle &&
        dateFin >= dateDebut;
}
// Rechercher une reservation en conflit
async function verifierConflit(conn, idCaravane, dateDebut, dateFin, verrouiller = false) {
    const [rows] = await conn.query(`
        SELECT idReservation
        FROM reservation
        WHERE idCaravane = ?
        AND (statut = 'confirmee' OR (statut = 'en_attente' AND dateCreation > DATE_SUB(NOW(), INTERVAL 30 MINUTE)))
        AND dateDebut <= ?
        AND dateFin >= ?
    ` + (verrouiller ? " FOR UPDATE" : ""), [idCaravane, dateFin, dateDebut]);
    return rows.length > 0;
}
// Verifier la disponibilite
async function checkDisponibilite(req, res) {
    try {
        const { idCaravane, dateDebut, dateFin } = req.query;
        if (!Number.isInteger(Number(idCaravane)) ||
            Number(idCaravane) <= 0 ||
            !datesValides(dateDebut, dateFin)) {
            return res.status(400).json({
                message: "Donnees invalides"
            });
        }
        const [caravanes] = await db.query(`
            SELECT statut FROM caravane
            WHERE idCaravane = ?
        `, [idCaravane]);
        if (caravanes.length === 0) {
            return res.status(404).json({
                message: "Caravane introuvable"
            });
        }
        const conflit = await verifierConflit(db, idCaravane, dateDebut, dateFin);
        res.json({
            disponible: caravanes[0].statut === "disponible" &&
                !conflit
        });
    }
    catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}
// Creer une reservation
async function createReservation(req, res) {
    let conn;
    try {
        const { idCaravane, dateDebut, dateFin, lieu } = req.body;
        if (!Number.isInteger(idCaravane) ||
            idCaravane <= 0 ||
            !datesValides(dateDebut, dateFin) ||
            typeof lieu !== "string" ||
            !lieu.trim() ||
            lieu.length > 255) {
            return res.status(400).json({
                message: "Donnees invalides"
            });
        }
        conn = await db.getConnection();
        await conn.beginTransaction();
        const [caravanes] = await conn.query(`
            SELECT * FROM caravane
            WHERE idCaravane = ?
            FOR UPDATE
        `, [idCaravane]);
        if (caravanes.length === 0) {
            await conn.rollback();
            return res.status(404).json({
                message: "Caravane introuvable"
            });
        }
        const conflit = await verifierConflit(conn, idCaravane, dateDebut, dateFin, true);
        if (caravanes[0].statut !== "disponible" || conflit) {
            await conn.rollback();
            return res.status(409).json({
                message: "Caravane indisponible"
            });
        }
        const [tarifs] = await conn.query(`
            SELECT prixJournalier
            FROM tarif
            WHERE idCaravane = ?
            AND actif = TRUE
            AND dateDebutValidite <= ?
            AND (
                dateFinValidite IS NULL
                OR dateFinValidite >= ?
            )
            ORDER BY dateDebutValidite DESC, idTarif DESC
            LIMIT 1
        `, [idCaravane, dateDebut, dateFin]);
        if (tarifs.length === 0) {
            await conn.rollback();
            return res.status(409).json({
                message: "Aucun tarif valide pour cette periode"
            });
        }
        const nombreJours = (new Date(dateFin) - new Date(dateDebut))
            / 86400000 + 1;
        const prixJournalier = Number(tarifs[0].prixJournalier);
        let prixTotal = Number((nombreJours * prixJournalier).toFixed(2));
        let idCodePromo = null;
        if (req.body.codePromo) {
            const [promos] = await conn.query(`SELECT * FROM code_promo WHERE code=? AND actif=TRUE AND CURDATE() BETWEEN dateDebutValidite AND dateExpiration`, [req.body.codePromo]);
            if (!promos.length) {
                await conn.rollback();
                return res.status(400).json({ message: 'Code promo invalide' });
            }
            idCodePromo = promos[0].idCodePromo;
            prixTotal = remise(prixTotal, promos[0]);
        }
        const [result] = await conn.query(`
            INSERT INTO reservation
            (dateDebut, dateFin, lieu, prixTotal,
             idClient, idCaravane, idCodePromo)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            dateDebut,
            dateFin,
            lieu.trim(),
            prixTotal,
            req.user.idUtilisateur,
            idCaravane, idCodePromo
        ]);
        await conn.commit();
        res.status(201).json({
            message: "Reservation creee",
            idReservation: result.insertId,
            nombreJours,
            prixJournalier,
            prixTotal,
            statut: "en_attente"
        });
    }
    catch (error) {
        if (conn)
            await conn.rollback();
        console.error(error);
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
    finally {
        if (conn)
            conn.release();
    }
}
// Reservations du client connecte
async function getMesReservations(req, res) {
    try {
        const [reservations] = await db.query(`
            SELECT r.*, c.nom AS caravane
            FROM reservation r
            JOIN caravane c
                ON r.idCaravane = c.idCaravane
            WHERE r.idClient = ?
            ORDER BY r.dateCreation DESC
        `, [req.user.idUtilisateur]);
        res.json(reservations);
    }
    catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}
// Toutes les reservations - Administrateur
async function getAllReservations(req, res) {
    try {
        const [reservations] = await db.query(`
            SELECT r.*, c.nom AS caravane,
                   u.nom AS nomClient,
                   u.prenom AS prenomClient
            FROM reservation r
            JOIN caravane c
                ON r.idCaravane = c.idCaravane
            JOIN utilisateur u
                ON r.idClient = u.idUtilisateur
            ORDER BY r.dateCreation DESC
        `);
        res.json(reservations);
    }
    catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}
const updateReservation = action(async (req, conn) => {
    const { dateDebut, dateFin, lieu } = req.body;
    if (!datesValides(dateDebut, dateFin) || typeof lieu !== 'string' || !lieu.trim() || lieu.length > 255)
        erreur(400, 'Donnees invalides');
    const [initial] = await conn.query('SELECT idCaravane FROM reservation WHERE idReservation=? AND idClient=?', [req.params.id, req.user.idUtilisateur]);
    if (!initial.length)
        erreur(404, 'Reservation introuvable');
    const idCaravane = initial[0].idCaravane;
    const [c] = await conn.query('SELECT statut FROM caravane WHERE idCaravane=? FOR UPDATE', [idCaravane]);
    const [rows] = await conn.query(`SELECT *, TIMESTAMPDIFF(SECOND,NOW(),dateDebut) AS delai, dateCreation > DATE_SUB(NOW(),INTERVAL 30 MINUTE) AS valide FROM reservation WHERE idReservation=? AND idClient=? FOR UPDATE`, [req.params.id, req.user.idUtilisateur]);
    const r = rows[0];
    if (!r || r.statut !== 'en_attente' || !r.valide || r.delai <= 172800)
        erreur(409, 'Modification impossible');
    const [conflits] = await conn.query(`SELECT idReservation FROM reservation WHERE idCaravane=? AND idReservation<>? AND (statut='confirmee' OR (statut='en_attente' AND dateCreation>DATE_SUB(NOW(),INTERVAL 30 MINUTE))) AND dateDebut<=? AND dateFin>=? FOR UPDATE`, [idCaravane, r.idReservation, dateFin, dateDebut]);
    if (c[0].statut !== 'disponible' || conflits.length)
        erreur(409, 'Caravane indisponible');
    const [tarifs] = await conn.query(`SELECT prixJournalier FROM tarif WHERE idCaravane=? AND actif=TRUE AND dateDebutValidite<=? AND (dateFinValidite IS NULL OR dateFinValidite>=?) ORDER BY dateDebutValidite DESC,idTarif DESC LIMIT 1`, [idCaravane, dateDebut, dateFin]);
    if (!tarifs.length)
        erreur(409, 'Aucun tarif valide');
    let prix = Number(tarifs[0].prixJournalier) * ((Date.parse(dateFin) - Date.parse(dateDebut)) / 86400000 + 1);
    if (r.idCodePromo) {
        const [promos] = await conn.query('SELECT * FROM code_promo WHERE idCodePromo=? AND actif=TRUE AND CURDATE() BETWEEN dateDebutValidite AND dateExpiration', [r.idCodePromo]);
        if (!promos.length)
            erreur(409, 'Code promo expire');
        prix = remise(prix, promos[0]);
    }
    await conn.query('UPDATE reservation SET dateDebut=?,dateFin=?,lieu=?,prixTotal=? WHERE idReservation=?', [dateDebut, dateFin, lieu.trim(), prix, r.idReservation]);
    return { data: { message: 'Reservation modifiee', prixTotal: prix } };
});
const cancelReservation = action(async (req, conn) => {
    const [rows] = await conn.query(`SELECT *, TIMESTAMPDIFF(SECOND,dateCreation,NOW()) AS age FROM reservation WHERE idReservation=? AND idClient=? FOR UPDATE`, [req.params.id, req.user.idUtilisateur]);
    const r = rows[0];
    if (!r)
        erreur(404, 'Reservation introuvable');
    if (r.age >= 86400 || !['en_attente', 'confirmee'].includes(r.statut))
        erreur(409, 'Annulation impossible');
    await conn.query("UPDATE reservation SET statut='annulee' WHERE idReservation=?", [r.idReservation]);
    await conn.query("UPDATE paiement SET statut='remboursement_demande' WHERE idReservation=? AND statut IN ('paye','partiel')", [r.idReservation]);
    return { data: { message: 'Reservation annulee' } };
});
module.exports = { updateReservation, cancelReservation,
    checkDisponibilite,
    createReservation,
    getMesReservations,
    getAllReservations
};

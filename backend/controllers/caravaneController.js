// Catalogue "Nos caravanes" (p.19-24) et zone Z4 de l'accueil (p.7, p.9)
const db = require("../config/db");
const { action, erreur } = require("../services/transaction");
const { dateValide, aujourdHui } = require("../services/regles");

const STATUTS = ["disponible", "reservee", "maintenance"]; // p.23 : Disponible, Reservee, En maintenance
const TAILLES = ["S", "M", "L"]; // p.21 et p.23
const CHAMPS_INVALIDES = "Veuillez remplir tous les champs obligatoires correctement"; // p.23 RG6.2

const catalogueQuery = `
    SELECT
        c.*,
        cat.nom AS categorie,
        z.nom AS zone,
        z.ville,
        t.prixJournalier,
        (SELECT GROUP_CONCAT(e.nom ORDER BY e.idEquipement SEPARATOR '|')
           FROM caravane_equipement ce JOIN equipement e ON e.idEquipement = ce.idEquipement
          WHERE ce.idCaravane = c.idCaravane) AS equipementsListe
    FROM caravane c
    JOIN categorie cat ON c.idCategorie = cat.idCategorie
    JOIN zone z ON c.idZone = z.idZone
    LEFT JOIN tarif t ON t.idTarif = (
        SELECT idTarif FROM tarif
        WHERE idCaravane = c.idCaravane
        AND actif = TRUE
        AND dateDebutValidite <= CURDATE()
        AND (dateFinValidite IS NULL OR dateFinValidite >= CURDATE())
        ORDER BY dateDebutValidite DESC, idTarif DESC
        LIMIT 1
    )
`;

// Une caravane est "Disponible" si son statut l'est, si son controle sanitaire
// et de securite est a jour, et si elle n'est pas reservee a la date demandee (p.9 R1 et R3)
const conditionDisponible = `
    c.statut = 'disponible' AND c.controleAJour = 1 AND t.prixJournalier IS NOT NULL
    AND NOT EXISTS (
        SELECT 1 FROM reservation r
        WHERE r.idCaravane = c.idCaravane
        AND (r.statut = 'confirmee' OR (r.statut = 'en_attente' AND r.dateCreation > DATE_SUB(NOW(), INTERVAL 30 MINUTE)))
        AND r.dateDebut <= ? AND r.dateFin >= ?
    )
`;

function formater(c) {
    const equipements = c.equipementsListe ? c.equipementsListe.split("|") : [];
    delete c.equipementsListe;
    return { ...c, equipements, equipementsPrincipaux: equipements.slice(0, 3) };
}

// Catalogue public : seulement les caravanes disponibles (p.22 RG2), avec filtres (p.21 RG1)
async function listerCaravanes(req, res) {
    try {
        const { categorie, taille, zone, date, limite } = req.query;
        const jour = date || aujourdHui();

        // RG1.4 : date de debut passee
        if (date !== undefined && (!dateValide(date) || date < aujourdHui())) {
            return res.status(400).json({ message: "Choisissez une date à venir", champ: "date" });
        }

        let sql = catalogueQuery + " WHERE " + conditionDisponible;
        const params = [jour, jour];
        if (categorie) {
            sql += " AND cat.nom = ?";
            params.push(categorie);
        }
        if (taille) {
            if (!TAILLES.includes(taille))
                return res.status(400).json({ message: "Taille invalide", champ: "taille" });
            sql += " AND c.taille = ?";
            params.push(taille);
        }
        if (zone) {
            sql += " AND c.idZone = ?";
            params.push(Number(zone));
        }
        sql += " ORDER BY c.idCaravane";
        const n = Number(limite);
        if (Number.isInteger(n) && n > 0 && n <= 50) {
            sql += " LIMIT ?";
            params.push(n);
        }

        const [caravanes] = await db.query(sql, params);
        res.status(200).json(caravanes.map(formater));
    } catch (error) {
        console.error("Erreur MySQL:", error.code, error.message);
        res.status(500).json({ message: "Un problème est survenu. Réessayez." });
    }
}

// Back office : toutes les caravanes, quel que soit leur statut
async function listerToutesLesCaravanes(req, res) {
    try {
        const [caravanes] = await db.query(catalogueQuery + " ORDER BY c.idCaravane");
        res.status(200).json(caravanes.map(formater));
    } catch (error) {
        res.status(500).json({ message: "Un problème est survenu. Réessayez." });
    }
}

async function lireCaravane(req, res) {
    try {
        const [caravanes] = await db.query(catalogueQuery + " WHERE c.idCaravane = ?", [req.params.id]);
        if (caravanes.length === 0) {
            return res.status(404).json({ message: "Caravane introuvable" });
        }
        res.status(200).json(formater(caravanes[0]));
    } catch (error) {
        res.status(500).json({ message: "Un problème est survenu. Réessayez." });
    }
}

// Validation du formulaire du back office (p.23 grille 4.1, RG6)
function lireFormulaire(body, avecStatut) {
    const d = {
        nom: typeof body.nom === "string" ? body.nom.trim() : "",
        description: typeof body.description === "string" ? body.description.trim() : null,
        immatriculation: typeof body.immatriculation === "string" ? body.immatriculation.trim() : "",
        capacite: Number(body.capacite),
        taille: body.taille,
        photo: typeof body.photo === "string" ? body.photo.trim() : "",
        idCategorie: Number(body.idCategorie),
        idZone: Number(body.idZone),
        prixJournalier: Number(body.prixJournalier),
        controleAJour:
            body.controleAJour === false || body.controleAJour === 0 || body.controleAJour === "0" ? 0 : 1,
        statut: avecStatut ? body.statut : "disponible"
    };
    const erreurs = [];
    if (!d.nom || d.nom.length > 100) erreurs.push("nom");
    if (!d.immatriculation) erreurs.push("immatriculation");
    if (!Number.isInteger(d.capacite) || d.capacite <= 0) erreurs.push("capacite");
    if (!TAILLES.includes(d.taille)) erreurs.push("taille");
    // Photo : format JPG ou PNG (p.23)
    if (!/^\S+\.(jpe?g|png)$/i.test(d.photo)) erreurs.push("photo");
    if (!Number.isInteger(d.idCategorie) || d.idCategorie <= 0) erreurs.push("idCategorie");
    if (!Number.isInteger(d.idZone) || d.idZone <= 0) erreurs.push("idZone");
    // Prix par jour : nombre positif (p.23)
    if (!Number.isFinite(d.prixJournalier) || d.prixJournalier <= 0) erreurs.push("prixJournalier");
    if (!STATUTS.includes(d.statut)) erreurs.push("statut");
    return { d, erreurs };
}

const ajouterCaravane = action(async (req, conn) => {
    const { d, erreurs } = lireFormulaire(req.body, req.body.statut !== undefined);
    if (erreurs.length) erreur(400, CHAMPS_INVALIDES, erreurs[0]);
    try {
        const [result] = await conn.query(
            `
            INSERT INTO caravane (nom, description, immatriculation, statut, capacite, taille, photo, controleAJour, idCategorie, idZone)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
            [
                d.nom,
                d.description || null,
                d.immatriculation,
                d.statut,
                d.capacite,
                d.taille,
                d.photo,
                d.controleAJour,
                d.idCategorie,
                d.idZone
            ]
        );
        await conn.query(
            "INSERT INTO tarif (prixJournalier, dateDebutValidite, idCaravane) VALUES (?, CURDATE(), ?)",
            [d.prixJournalier, result.insertId]
        );
        // RG6.1 : catalogue mis a jour immediatement (lecture directe en base)
        return { status: 201, data: { message: "Caravane enregistrée", idCaravane: result.insertId } };
    } catch (e) {
        if (e.code === "ER_DUP_ENTRY") erreur(409, "Immatriculation déjà utilisée", "immatriculation");
        if (e.code === "ER_NO_REFERENCED_ROW_2") erreur(400, CHAMPS_INVALIDES, "idCategorie");
        throw e;
    }
});

// Reservation "en cours" : confirmee (ou bloquee pour paiement) et pas encore terminee
async function aReservationEnCours(conn, idCaravane) {
    const [r] = await conn.query(
        `
        SELECT 1 FROM reservation
        WHERE idCaravane = ?
        AND dateFin >= CURDATE()
        AND (statut = 'confirmee' OR (statut = 'en_attente' AND dateCreation > DATE_SUB(NOW(), INTERVAL 30 MINUTE)))
        LIMIT 1
    `,
        [idCaravane]
    );
    return r.length > 0;
}

const modifierCaravane = action(async (req, conn) => {
    const { id } = req.params;
    const { d, erreurs } = lireFormulaire(req.body, true);
    if (erreurs.length) erreur(400, CHAMPS_INVALIDES, erreurs[0]);

    const [actuelle] = await conn.query(
        `
        SELECT c.statut, (SELECT prixJournalier FROM tarif WHERE idCaravane = c.idCaravane AND actif = TRUE
                          ORDER BY dateDebutValidite DESC, idTarif DESC LIMIT 1) AS prix
        FROM caravane c WHERE c.idCaravane = ? FOR UPDATE`,
        [id]
    );
    if (!actuelle.length) erreur(404, "Caravane introuvable");

    // RG7.2 : pas de changement de statut si une reservation est en cours
    if (actuelle[0].statut !== d.statut && (await aReservationEnCours(conn, id)))
        erreur(
            409,
            "Impossible de changer le statut : cette caravane fait l’objet d’une réservation en cours",
            "statut"
        );

    try {
        await conn.query(
            `
            UPDATE caravane SET nom = ?, description = ?, immatriculation = ?, statut = ?, capacite = ?,
                taille = ?, photo = ?, controleAJour = ?, idCategorie = ?, idZone = ?
            WHERE idCaravane = ?
        `,
            [
                d.nom,
                d.description || null,
                d.immatriculation,
                d.statut,
                d.capacite,
                d.taille,
                d.photo,
                d.controleAJour,
                d.idCategorie,
                d.idZone,
                id
            ]
        );
    } catch (e) {
        if (e.code === "ER_DUP_ENTRY") erreur(409, "Immatriculation déjà utilisée", "immatriculation");
        if (e.code === "ER_NO_REFERENCED_ROW_2") erreur(400, CHAMPS_INVALIDES, "idCategorie");
        throw e;
    }

    // Nouveau prix : l'ancien tarif est cloture, un nouveau commence aujourd'hui
    if (Number(actuelle[0].prix) !== d.prixJournalier) {
        await conn.query(
            "UPDATE tarif SET actif = FALSE, dateFinValidite = DATE_SUB(CURDATE(), INTERVAL 1 DAY) WHERE idCaravane = ? AND actif = TRUE AND dateDebutValidite < CURDATE()",
            [id]
        );
        await conn.query(
            "UPDATE tarif SET actif = FALSE WHERE idCaravane = ? AND actif = TRUE AND dateDebutValidite >= CURDATE()",
            [id]
        );
        await conn.query(
            "INSERT INTO tarif (prixJournalier, dateDebutValidite, idCaravane) VALUES (?, CURDATE(), ?)",
            [d.prixJournalier, id]
        );
    }
    return { data: { message: "Caravane enregistrée" } };
});

// "Supprimer" depuis le back office : la caravane passe "En maintenance"
// et disparait du catalogue (p.23 RG7.1). Le document ne prevoit pas de suppression definitive.
const retirerCaravane = action(async (req, conn) => {
    const { id } = req.params;
    const [c] = await conn.query("SELECT statut FROM caravane WHERE idCaravane = ? FOR UPDATE", [id]);
    if (!c.length) erreur(404, "Caravane introuvable");
    if (c[0].statut !== "maintenance" && (await aReservationEnCours(conn, id)))
        erreur(
            409,
            "Impossible de changer le statut : cette caravane fait l’objet d’une réservation en cours"
        );
    await conn.query("UPDATE caravane SET statut = 'maintenance' WHERE idCaravane = ?", [id]);
    return { data: { message: "Caravane retirée du catalogue (statut En maintenance)" } };
});

module.exports = {
    listerCaravanes,
    listerToutesLesCaravanes,
    lireCaravane,
    ajouterCaravane,
    modifierCaravane,
    retirerCaravane
};

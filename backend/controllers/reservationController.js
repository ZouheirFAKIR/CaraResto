// Reservation (p.25-30), modification (Charte p.5-6 ; dossier Zouheir)
// et annulation (Charte p.6 ; dossier Aboubakar)
const db = require("../config/db");
const { aujourdHui, jours, datesValides, calculTotal, echeancier, arrondi } = require("../services/regles");
const { emailValide, telephoneValide, nomValide, texte } = require("../services/validation");
const { action, erreur } = require("../services/transaction");
const { envoyerEmail } = require("../services/email");

const ACTIVITES = ["Snack", "Café", "Crêperie", "Glacier", "Autre"]; // p.27
const MSG_DATES = "Choisissez des dates valides."; // RG1.2
const MSG_RESERVEE = "Cette caravane est déjà réservée sur ces dates."; // RG1.3
const MSG_PROMO = "Ce code n’est pas valide."; // RG5.2

// Reservation qui bloque la caravane : confirmee, ou en attente de paiement depuis moins de 30 min (RG8)
const BLOQUANTE = `(statut = 'confirmee' OR (statut = 'en_attente' AND dateCreation > DATE_SUB(NOW(), INTERVAL 30 MINUTE)))`;

async function verifierConflit(conn, idCaravane, dateDebut, dateFin, verrouiller = false, exclure = 0) {
    const [rows] = await conn.query(
        `
        SELECT idReservation FROM reservation
        WHERE idCaravane = ? AND idReservation <> ? AND ${BLOQUANTE}
        AND dateDebut <= ? AND dateFin >= ?
    ` + (verrouiller ? " FOR UPDATE" : ""),
        [idCaravane, exclure, dateFin, dateDebut]
    );
    return rows.length > 0;
}

async function tarifPour(conn, idCaravane, dateDebut, dateFin) {
    const [tarifs] = await conn.query(
        `
        SELECT prixJournalier FROM tarif
        WHERE idCaravane = ? AND actif = TRUE AND dateDebutValidite <= ?
        AND (dateFinValidite IS NULL OR dateFinValidite >= ?)
        ORDER BY dateDebutValidite DESC, idTarif DESC LIMIT 1
    `,
        [idCaravane, dateDebut, dateFin]
    );
    return tarifs.length ? Number(tarifs[0].prixJournalier) : null;
}

async function promoValide(conn, code) {
    const [promos] = await conn.query(
        "SELECT * FROM code_promo WHERE code = ? AND actif = TRUE AND CURDATE() BETWEEN dateDebutValidite AND dateExpiration",
        [code]
    );
    return promos[0] || null;
}

async function optionsChoisies(conn, ids) {
    if (ids === undefined || ids === null) return [];
    if (!Array.isArray(ids) || !ids.every(Number.isInteger)) erreur(400, "Option invalide", "options");
    const uniques = [...new Set(ids)]; // RG3 : chaque option ajoutee une seule fois
    if (!uniques.length) return [];
    const [rows] = await conn.query(
        "SELECT idOption, nom, prix FROM option_location WHERE actif = TRUE AND prix IS NOT NULL AND idOption IN (?)",
        [uniques]
    );
    if (rows.length !== uniques.length) erreur(400, "Option invalide", "options");
    return rows;
}

// Calcul commun au devis, a la creation et a la modification
async function calculer(
    conn,
    { idCaravane, dateDebut, dateFin, options, codePromo },
    { verrouiller = false, exclure = 0 } = {}
) {
    if (!Number.isInteger(idCaravane) || idCaravane <= 0) erreur(400, "Caravane introuvable");
    if (!datesValides(dateDebut, dateFin)) erreur(400, MSG_DATES, "dateDebut");

    const [caravanes] = await conn.query(
        "SELECT idCaravane, nom, statut, controleAJour FROM caravane WHERE idCaravane = ?" +
            (verrouiller ? " FOR UPDATE" : ""),
        [idCaravane]
    );
    if (!caravanes.length) erreur(404, "Caravane introuvable");
    const caravane = caravanes[0];
    // p.9 R3 : maintenance, reservee ou controle pas a jour => jamais disponible
    if (caravane.statut !== "disponible" || !Number(caravane.controleAJour))
        erreur(409, "Cette caravane n’est pas disponible pour le moment.", "dateDebut");
    if (await verifierConflit(conn, idCaravane, dateDebut, dateFin, verrouiller, exclure))
        erreur(409, MSG_RESERVEE, "dateDebut");

    const prixJournalier = await tarifPour(conn, idCaravane, dateDebut, dateFin);
    if (prixJournalier === null) erreur(409, "Aucun tarif valide pour cette période", "dateDebut");

    const opts = await optionsChoisies(conn, options);
    let promo = null;
    if (codePromo) {
        if (typeof codePromo !== "string" || codePromo.length < 3 || codePromo.length > 20)
            erreur(400, MSG_PROMO, "codePromo");
        promo = await promoValide(conn, codePromo.trim());
        if (!promo) erreur(400, MSG_PROMO, "codePromo");
    }
    const nbJours = jours(dateDebut, dateFin);
    const montants = calculTotal(
        nbJours,
        prixJournalier,
        opts.map(o => o.prix),
        promo
    );
    const delai = (Date.parse(dateDebut) - Date.parse(aujourdHui())) / 86400000;
    // RG6.2 : moins de 7 jours avant le debut => paiement en 1 fois seulement
    const plusieursFois = delai >= 7;
    return {
        caravane,
        nbJours,
        prixJournalier,
        options: opts,
        promo,
        ...montants,
        plusieursFois,
        echeanciers: Object.fromEntries(
            [1, 2, 3]
                .filter(n => n === 1 || plusieursFois)
                .map(n => [n, echeancier(montants.total, n, delai)])
        )
    };
}

// RG1 : message de disponibilite
async function verifierDisponibilite(req, res) {
    try {
        const { idCaravane, dateDebut, dateFin } = req.query;
        if (!datesValides(dateDebut, dateFin))
            return res.status(400).json({ disponible: false, message: MSG_DATES, champ: "dateDebut" });
        const [caravanes] = await db.query(
            "SELECT statut, controleAJour FROM caravane WHERE idCaravane = ?",
            [Number(idCaravane)]
        );
        if (!caravanes.length) return res.status(404).json({ message: "Caravane introuvable" });
        const libre =
            caravanes[0].statut === "disponible" &&
            Number(caravanes[0].controleAJour) === 1 &&
            !(await verifierConflit(db, Number(idCaravane), dateDebut, dateFin));
        const fr = d => d.split("-").reverse().join("/");
        res.json({
            disponible: libre,
            message: libre
                ? `Votre caravane est disponible du ${fr(dateDebut)} au ${fr(dateFin)}`
                : MSG_RESERVEE
        });
    } catch (error) {
        res.status(500).json({ message: "Un problème est survenu. Réessayez." });
    }
}

// Recapitulatif calcule par le systeme (RG1.1, RG3, RG5, RG6.1, RG11)
const devis = action(async (req, conn) => {
    const r = await calculer(conn, req.body);
    delete r.caravane;
    return { data: { ...r, promo: r.promo ? { code: r.promo.code, message: "Code appliqué" } : null } };
});

// Creation : appelee au clic sur "Confirmer et payer" ; la caravane est bloquee 30 minutes (RG8)
const creerReservation = action(async (req, conn) => {
    const b = req.body;
    const typeActivite = b.typeActivite;
    const idZone = Number(b.idZone);
    const prenom = texte(b.prenom),
        nom = texte(b.nom),
        email = texte(b.email),
        telephone = texte(b.telephone);
    const nomActivite = texte(b.nomActivite),
        remarques = texte(b.remarques);

    if (!datesValides(b.dateDebut, b.dateFin)) erreur(400, MSG_DATES, "dateDebut");
    // RG2.2
    if (!ACTIVITES.includes(typeActivite) || !Number.isInteger(idZone) || idZone <= 0)
        erreur(
            400,
            "Choisissez un type d’activité et une zone.",
            ACTIVITES.includes(typeActivite) ? "idZone" : "typeActivite"
        );
    const [zones] = await conn.query("SELECT idZone, nom, ville FROM zone WHERE idZone = ?", [idZone]);
    if (!zones.length) erreur(400, "Choisissez un type d’activité et une zone.", "idZone");
    // RG4.1 a RG4.3
    if (!nomValide(prenom)) erreur(400, "Indiquez votre prénom et votre nom.", "prenom");
    if (!nomValide(nom)) erreur(400, "Indiquez votre prénom et votre nom.", "nom");
    if (!emailValide(email)) erreur(400, "L’adresse e-mail doit contenir @ et une adresse valide.", "email");
    if (!telephoneValide(telephone))
        erreur(400, "Vérifiez votre numéro de téléphone (10 chiffres).", "telephone");
    if (nomActivite.length > 100) erreur(400, "100 caractères au maximum", "nomActivite");
    if (remarques.length > 500) erreur(400, "500 caractères au maximum", "remarques");
    // RG9.2
    if (b.conditionsAcceptees !== true)
        erreur(400, "Vous devez accepter les conditions de location.", "conditionsAcceptees");

    const c = await calculer(conn, b, { verrouiller: true });
    const [result] = await conn.query(
        `
        INSERT INTO reservation
        (dateDebut, dateFin, lieu, typeActivite, idZone, prenom, nom, email, telephone, nomActivite, remarques,
         prixLocation, montantOptions, remise, prixTotal, idClient, idCaravane, idCodePromo)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
        [
            b.dateDebut,
            b.dateFin,
            `${zones[0].nom} (${zones[0].ville})`,
            typeActivite,
            idZone,
            prenom,
            nom,
            email,
            telephone,
            nomActivite || null,
            remarques || null,
            c.prixLocation,
            c.montantOptions,
            c.remise,
            c.total,
            req.user.idUtilisateur,
            b.idCaravane,
            c.promo ? c.promo.idCodePromo : null
        ]
    );
    for (const o of c.options)
        await conn.query("INSERT INTO reservation_option (idReservation, idOption, prix) VALUES (?, ?, ?)", [
            result.insertId,
            o.idOption,
            o.prix
        ]);

    return {
        status: 201,
        data: {
            message: "Caravane bloquée 30 minutes, le temps du paiement",
            idReservation: result.insertId,
            nombreJours: c.nbJours,
            prixJournalier: c.prixJournalier,
            prixLocation: c.prixLocation,
            montantOptions: c.montantOptions,
            remise: c.remise,
            prixTotal: c.total,
            statut: "en_attente"
        }
    };
});

const SELECT_RESERVATION = `
    SELECT r.*, c.nom AS caravane, z.nom AS zone,
           (SELECT GROUP_CONCAT(o.nom SEPARATOR ', ') FROM reservation_option ro
              JOIN option_location o ON o.idOption = ro.idOption WHERE ro.idReservation = r.idReservation) AS options,
           TIMESTAMPDIFF(SECOND, r.dateCreation, NOW()) < 86400 AS annulable,
           TIMESTAMPDIFF(SECOND, NOW(), r.dateDebut) > 172800 AS modifiable,
           r.dateCreation > DATE_SUB(NOW(), INTERVAL 30 MINUTE) AS bloqueeValide
    FROM reservation r
    JOIN caravane c ON r.idCaravane = c.idCaravane
    LEFT JOIN zone z ON z.idZone = r.idZone`;

// Espace client : suivi des reservations (Charte p.6)
async function mesReservations(req, res) {
    try {
        const [reservations] = await db.query(
            SELECT_RESERVATION + " WHERE r.idClient = ? ORDER BY r.dateCreation DESC",
            [req.user.idUtilisateur]
        );
        res.json(reservations);
    } catch (error) {
        res.status(500).json({ message: "Un problème est survenu. Réessayez." });
    }
}

// ---------- Modification (dossier Zouheir ; Charte p.5-6 : jusqu'a 48 h avant le debut) ----------
async function chargerPourModification(conn, req) {
    const [rows] = await conn.query(
        `
        SELECT r.*, TIMESTAMPDIFF(SECOND, NOW(), r.dateDebut) AS delai,
               r.dateCreation > DATE_SUB(NOW(), INTERVAL 30 MINUTE) AS bloqueeValide
        FROM reservation r WHERE r.idReservation = ? AND r.idClient = ? FOR UPDATE`,
        [req.params.id, req.user.idUtilisateur]
    );
    const r = rows[0];
    if (!r) erreur(404, "Réservation introuvable");
    // Precondition : reservation confirmee (ou en attente de paiement encore valide), non annulee
    const ouverte = r.statut === "confirmee" || (r.statut === "en_attente" && Number(r.bloqueeValide));
    if (!ouverte) erreur(409, "Cette réservation ne peut plus être modifiée.");
    // A1 : moins de 48 heures avant le debut
    if (Number(r.delai) <= 172800) erreur(409, "Le délai pour modifier cette réservation est dépassé");
    return r;
}

async function nouveauCalcul(conn, req, r) {
    const { dateDebut, dateFin } = req.body;
    const [opts] = await conn.query("SELECT idOption FROM reservation_option WHERE idReservation = ?", [
        r.idReservation
    ]);
    const options = Array.isArray(req.body.options) ? req.body.options : opts.map(o => o.idOption);
    // Le code promo deja utilise reste applique s'il est encore valide
    let codePromo;
    if (r.idCodePromo) {
        const [p] = await conn.query("SELECT code FROM code_promo WHERE idCodePromo = ?", [r.idCodePromo]);
        if (p.length && (await promoValide(conn, p[0].code))) codePromo = p[0].code;
    }
    return calculer(
        conn,
        { idCaravane: r.idCaravane, dateDebut, dateFin, options, codePromo },
        { verrouiller: true, exclure: r.idReservation }
    );
}

// Etape 5 : recapitulatif ancien prix / nouveau prix
const apercuModification = action(async (req, conn) => {
    const r = await chargerPourModification(conn, req);
    const c = await nouveauCalcul(conn, req, r);
    return {
        data: {
            ancienPrix: Number(r.prixTotal),
            nouveauPrix: c.total,
            difference: arrondi(c.total - Number(r.prixTotal))
        }
    };
});

// Etapes 6 a 9 : confirmation, supplement ou remboursement de la difference
const modifierReservation = action(async (req, conn) => {
    const r = await chargerPourModification(conn, req);
    const c = await nouveauCalcul(conn, req, r);
    const difference = arrondi(c.total - Number(r.prixTotal));

    if (r.statut === "confirmee" && difference !== 0) {
        if (process.env.NODE_ENV === "production" && process.env.PAYMENT_MODE !== "simulation")
            erreur(503, "Prestataire de paiement non configuré");
        // Etape 7 : supplement paye par carte (simulation) ; A6 : difference remboursee
        await conn.query(
            "INSERT INTO paiement (montant, nbEcheances, datePaiement, statut, referenceTransaction, idReservation, typePaiement) VALUES (?, 1, NOW(), ?, ?, ?, ?)",
            [
                Math.abs(difference),
                difference > 0 ? "paye" : "remboursement_demande",
                "SIM-" + require("crypto").randomUUID(),
                r.idReservation,
                difference > 0 ? "supplement" : "difference"
            ]
        );
    }
    await conn.query("DELETE FROM reservation_option WHERE idReservation = ?", [r.idReservation]);
    for (const o of c.options)
        await conn.query("INSERT INTO reservation_option (idReservation, idOption, prix) VALUES (?, ?, ?)", [
            r.idReservation,
            o.idOption,
            o.prix
        ]);
    await conn.query(
        "UPDATE reservation SET dateDebut = ?, dateFin = ?, prixLocation = ?, montantOptions = ?, remise = ?, prixTotal = ? WHERE idReservation = ?",
        [
            req.body.dateDebut,
            req.body.dateFin,
            c.prixLocation,
            c.montantOptions,
            c.remise,
            c.total,
            r.idReservation
        ]
    );

    await envoyerEmail(
        r.email || req.user.email,
        `Réservation n° ${r.idReservation} modifiée`,
        `Nouvelles dates : du ${req.body.dateDebut} au ${req.body.dateFin}\nAncien prix : ${r.prixTotal} dirhams\nNouveau prix : ${c.total} dirhams`
    );
    return {
        data: {
            message: "Réservation modifiée",
            ancienPrix: Number(r.prixTotal),
            nouveauPrix: c.total,
            difference
        }
    };
});

// ---------- Annulation (dans les 24 heures qui suivent la reservation, remboursement total) ----------
const annulerReservation = action(async (req, conn) => {
    const [rows] = await conn.query(
        "SELECT *, TIMESTAMPDIFF(SECOND, dateCreation, NOW()) AS age FROM reservation WHERE idReservation = ? AND idClient = ? FOR UPDATE",
        [req.params.id, req.user.idUtilisateur]
    );
    const r = rows[0];
    if (!r) erreur(404, "Réservation introuvable");
    if (!["en_attente", "confirmee"].includes(r.statut))
        erreur(409, "Cette réservation est déjà annulée ou terminée.");
    // A2 dossier Aboubakar : delai de 24 heures depasse
    if (r.age >= 86400)
        erreur(409, "L’annulation n’est possible que dans les 24 heures qui suivent la réservation.");
    await conn.query("UPDATE reservation SET statut = 'annulee' WHERE idReservation = ?", [r.idReservation]);
    // Remboursement total, valide ensuite par l'administrateur
    await conn.query(
        "UPDATE paiement SET statut = 'remboursement_demande' WHERE idReservation = ? AND statut IN ('paye', 'partiel')",
        [r.idReservation]
    );
    await envoyerEmail(
        r.email || req.user.email,
        `Réservation n° ${r.idReservation} annulée`,
        "Votre réservation est annulée. Si vous avez payé, vous serez remboursé en totalité après validation."
    );
    return { data: { message: "Réservation annulée" } };
});

module.exports = {
    verifierDisponibilite,
    devis,
    creerReservation,
    mesReservations,
    apercuModification,
    modifierReservation,
    annulerReservation
};

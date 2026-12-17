// Paiement (p.28-30 ; dossier Zakaria "Effectuer le paiement")
// Le document prevoit le formulaire securise du Centre Monetique Interbancaire (RG7).
// Tant qu'il n'est pas branche, le paiement est SIMULE : aucune donnee de carte
// n'est demandee ni enregistree (RG7, p.41 RG18).
const crypto = require("crypto");
const { action, erreur } = require("../services/transaction");
const { echeancier, aujourdHui } = require("../services/regles");
const { envoyerEmail } = require("../services/email");

const MSG_SERVEUR = "Un problème est survenu. Rien n’a été débité. Réessayez."; // RG10.3

function prestataireDisponible() {
    if (process.env.NODE_ENV === "production" && process.env.PAYMENT_MODE !== "simulation")
        erreur(503, "Le paiement en ligne n’est pas encore disponible.");
}

// RG10.2 : commission du sponsor sur chaque echeance payee.
// Le taux est "fixe avec le sponsor" (Charte) : il n'est pas dans les documents -> variable COMMISSION_RATE.
async function commission(conn, idEcheance, montant) {
    const taux = Number(process.env.COMMISSION_RATE);
    const sponsor = Number(process.env.SPONSOR_ID);
    if (!Number.isFinite(taux) || taux < 0 || taux > 100 || !Number.isInteger(sponsor) || sponsor <= 0)
        erreur(503, "Commission non configurée (COMMISSION_RATE, SPONSOR_ID)");
    const [s] = await conn.query("SELECT idSponsor FROM sponsor WHERE idSponsor = ? AND statut = 'actif'", [
        sponsor
    ]);
    if (!s.length) erreur(503, "Sponsor indisponible");
    await conn.query("INSERT INTO commission (montant, idEcheance, idSponsor) VALUES (?, ?, ?)", [
        Math.round(montant * taux) / 100,
        idEcheance,
        sponsor
    ]);
}

const payer = action(async (req, conn) => {
    prestataireDisponible();
    const { idReservation, nbEcheances, conditionsAcceptees } = req.body;
    if (conditionsAcceptees !== true)
        erreur(400, "Vous devez accepter les conditions de location.", "conditionsAcceptees"); // RG9.2
    if (!Number.isInteger(idReservation) || ![1, 2, 3].includes(nbEcheances))
        erreur(400, "Choisissez une modalité de paiement.", "nbEcheances");

    const [initial] = await conn.query(
        "SELECT idCaravane FROM reservation WHERE idReservation = ? AND idClient = ?",
        [idReservation, req.user.idUtilisateur]
    );
    if (!initial.length) erreur(404, "Réservation introuvable");
    await conn.query("SELECT idCaravane FROM caravane WHERE idCaravane = ? FOR UPDATE", [
        initial[0].idCaravane
    ]);
    const [rows] = await conn.query(
        `
        SELECT r.*, c.nom AS caravane, dateCreation > DATE_SUB(NOW(), INTERVAL 30 MINUTE) AS valide, DATEDIFF(dateDebut, ?) AS delai
        FROM reservation r JOIN caravane c ON c.idCaravane = r.idCaravane
        WHERE idReservation = ? AND idClient = ? FOR UPDATE`,
        [aujourdHui(), idReservation, req.user.idUtilisateur]
    );
    const r = rows[0];
    if (r.statut === "confirmee") erreur(409, "Cette réservation est déjà payée.");
    // RG8.1 : apres 30 minutes sans paiement, la reservation n'est pas confirmee
    if (r.statut !== "en_attente" || !Number(r.valide))
        erreur(
            409,
            "Le délai de 30 minutes est dépassé : la caravane n’est plus bloquée. Recommencez la réservation."
        );
    // RG6.2
    if (nbEcheances > 1 && r.delai < 7)
        erreur(400, "Le paiement en plusieurs fois n’est pas disponible pour cette date.", "nbEcheances");

    const [p] = await conn.query(
        "INSERT INTO paiement (montant, nbEcheances, datePaiement, statut, referenceTransaction, idReservation) VALUES (?, ?, NOW(), ?, ?, ?)",
        [
            r.prixTotal,
            nbEcheances,
            nbEcheances === 1 ? "paye" : "partiel",
            "SIM-" + crypto.randomUUID(),
            idReservation
        ]
    );
    const plan = echeancier(r.prixTotal, nbEcheances, r.delai);
    for (const e of plan) {
        const [ins] = await conn.query(
            "INSERT INTO echeance (dateEcheance, montant, statut, idPaiement) VALUES (?, ?, ?, ?)",
            [e.date, e.montant, e.numero === 1 ? "payee" : "en_attente", p.insertId]
        );
        if (e.numero === 1) await commission(conn, ins.insertId, e.montant);
    }
    // RG10 : reservation enregistree et confirmee
    await conn.query("UPDATE reservation SET statut = 'confirmee' WHERE idReservation = ?", [idReservation]);

    const lignes = plan.map(e => `Échéance ${e.numero} : ${e.montant} dirhams le ${e.date}`).join("\n");
    await envoyerEmail(
        r.email || req.user.email,
        `Réservation enregistrée n° ${idReservation}`,
        `Caravane : ${r.caravane}\nDu ${r.dateDebut} au ${r.dateFin}\nMontant payé aujourd’hui : ${plan[0].montant} dirhams\nTotal : ${r.prixTotal} dirhams\n${lignes}\n\nReçu de paiement (référence de transaction conservée par Cara’Resto, aucune donnée de carte enregistrée).`
    );

    // RG10.1
    return {
        status: 201,
        data: {
            message: "Réservation enregistrée",
            idReservation,
            dateDebut: r.dateDebut,
            dateFin: r.dateFin,
            montantPaye: plan[0].montant,
            total: Number(r.prixTotal),
            echeancier: plan,
            simulation: true
        }
    };
}, MSG_SERVEUR);

const payerEcheance = action(async (req, conn) => {
    prestataireDisponible();
    const [ids] = await conn.query(
        "SELECT p.idReservation FROM echeance e JOIN paiement p ON p.idPaiement = e.idPaiement WHERE e.idEcheance = ?",
        [req.params.id]
    );
    if (!ids.length) erreur(404, "Échéance introuvable");
    const [r] = await conn.query(
        "SELECT * FROM reservation WHERE idReservation = ? AND idClient = ? FOR UPDATE",
        [ids[0].idReservation, req.user.idUtilisateur]
    );
    if (!r.length) erreur(404, "Échéance introuvable");
    if (r[0].statut !== "confirmee") erreur(409, "Réservation non confirmée");
    const [e] = await conn.query("SELECT * FROM echeance WHERE idEcheance = ? FOR UPDATE", [req.params.id]);
    if (e[0].statut !== "en_attente") erreur(409, "Échéance déjà payée");
    await conn.query("UPDATE echeance SET statut = 'payee' WHERE idEcheance = ?", [req.params.id]);
    await commission(conn, req.params.id, Number(e[0].montant));
    await conn.query(
        "UPDATE paiement SET statut = 'paye' WHERE idPaiement = ? AND NOT EXISTS (SELECT 1 FROM echeance WHERE idPaiement = ? AND statut <> 'payee')",
        [e[0].idPaiement, e[0].idPaiement]
    );
    await envoyerEmail(
        r[0].email || req.user.email,
        "Reçu de paiement Cara’Resto",
        `Échéance payée : ${e[0].montant} dirhams (réservation n° ${r[0].idReservation}).`
    );
    return { data: { message: "Échéance payée" } };
}, MSG_SERVEUR);

const mesPaiements = action(async (req, conn) => {
    const [rows] = await conn.query(
        `
        SELECT p.idPaiement, p.idReservation, p.statut, p.typePaiement, e.idEcheance, e.dateEcheance,
               e.montant AS montantEcheance, e.statut AS statutEcheance
        FROM paiement p JOIN reservation r ON r.idReservation = p.idReservation
        JOIN echeance e ON e.idPaiement = p.idPaiement
        WHERE r.idClient = ? ORDER BY e.dateEcheance`,
        [req.user.idUtilisateur]
    );
    return { data: rows };
});

// Validation du remboursement par l'administrateur (dossier Aboubakar, "Annuler une reservation" etape 7)
const validerRemboursement = action(async (req, conn) => {
    prestataireDisponible();
    const [p] = await conn.query("SELECT * FROM paiement WHERE idPaiement = ? FOR UPDATE", [req.params.id]);
    if (!p.length || p[0].statut !== "remboursement_demande") erreur(409, "Remboursement indisponible");
    await conn.query("UPDATE paiement SET statut = 'rembourse' WHERE idPaiement = ?", [req.params.id]);
    await conn.query(
        "UPDATE commission SET statut = 'annulee' WHERE idEcheance IN (SELECT idEcheance FROM echeance WHERE idPaiement = ?)",
        [req.params.id]
    );
    await conn.query(
        "UPDATE echeance SET statut = IF(statut = 'payee', 'remboursee', 'annulee') WHERE idPaiement = ?",
        [req.params.id]
    );
    return { data: { message: "Remboursement validé" } };
});

// Back office : remboursements a valider (dossier Aboubakar)
const listeRemboursements = action(async (req, conn) => {
    const [rows] = await conn.query(`
        SELECT p.idPaiement, p.idReservation, u.prenom, u.nom, u.email, p.montant, p.typePaiement, p.statut, p.datePaiement
        FROM paiement p
        JOIN reservation r ON r.idReservation = p.idReservation
        JOIN utilisateur u ON u.idUtilisateur = r.idClient
        WHERE p.statut IN ('remboursement_demande', 'rembourse')
        ORDER BY p.idPaiement DESC`);
    return { data: rows };
});

module.exports = { payer, payerEcheance, mesPaiements, validerRemboursement, listeRemboursements };

const { action, erreur } = require('../services/transaction');
const { repartition } = require('../services/regles');
const crypto = require('crypto');


function demo() {
    console.log("PAYMENT_MODE:", JSON.stringify(process.env.PAYMENT_MODE));

    if (process.env.NODE_ENV === 'production' &&
        process.env.PAYMENT_MODE !== 'simulation') {
        erreur(503, 'Prestataire de paiement non configure');
    }
}


async function commission(conn, id, montant) {
    const taux = Number(process.env.COMMISSION_RATE);
    const sponsor = Number(process.env.SPONSOR_ID);
    if (!Number.isFinite(taux) || taux < 0 || taux > 100 || !Number.isInteger(sponsor) || sponsor <= 0)
        erreur(503, 'Commission non configuree');
    const [s] = await conn.query("SELECT idSponsor FROM sponsor WHERE idSponsor=? AND statut='actif'", [sponsor]);
    if (!s.length)
        erreur(503, 'Sponsor indisponible');
    await conn.query('INSERT INTO commission (montant,idEcheance,idSponsor) VALUES (?,?,?)', [Math.round(montant * taux) / 100, id, sponsor]);
}
const payer = action(async (req, conn) => {
    demo();
    const { idReservation, nbEcheances, conditionsAcceptees } = req.body;
    if (!Number.isInteger(idReservation) || ![1, 2, 3].includes(nbEcheances) || conditionsAcceptees !== true)
        erreur(400, 'Donnees invalides ou conditions non acceptees');
    const [initial] = await conn.query('SELECT idCaravane FROM reservation WHERE idReservation=? AND idClient=?', [idReservation, req.user.idUtilisateur]);
    if (!initial.length)
        erreur(404, 'Reservation introuvable');
    const [caravanes] = await conn.query('SELECT statut FROM caravane WHERE idCaravane=? FOR UPDATE', [initial[0].idCaravane]);
    if (caravanes[0].statut !== 'disponible')
        erreur(409, 'Caravane indisponible');
    const [rows] = await conn.query(`SELECT *,dateCreation>DATE_SUB(NOW(),INTERVAL 30 MINUTE) AS valide,DATEDIFF(dateDebut,CURDATE()) AS delai FROM reservation WHERE idReservation=? AND idClient=? FOR UPDATE`, [idReservation, req.user.idUtilisateur]);
    const r = rows[0];
    if (!r)
        erreur(404, 'Reservation introuvable');
    if (r.statut !== 'en_attente' || !r.valide)
        erreur(409, 'Reservation expiree ou deja traitee');
    if (nbEcheances > 1 && r.delai < 7)
        erreur(400, 'Paiement en plusieurs fois indisponible');
    const [p] = await conn.query('INSERT INTO paiement (montant,nbEcheances,datePaiement,statut,referenceTransaction,idReservation) VALUES (?,?,NOW(),?,?,?)', [r.prixTotal, nbEcheances, nbEcheances === 1 ? 'paye' : 'partiel', 'SIM-' + crypto.randomUUID(), idReservation]);
    const montants = repartition(r.prixTotal, nbEcheances);
    for (let i = 0; i < nbEcheances; i++) {
        const [e] = await conn.query('INSERT INTO echeance (dateEcheance,montant,statut,idPaiement) VALUES (DATE_ADD(CURDATE(),INTERVAL ? DAY),?,?,?)', [Math.floor(r.delai * i / nbEcheances), montants[i], i === 0 ? 'payee' : 'en_attente', p.insertId]);
        if (i === 0)
            await commission(conn, e.insertId, montants[i]);
    }
    await conn.query("UPDATE reservation SET statut='confirmee' WHERE idReservation=?", [idReservation]);
    return { status: 201, data: { message: 'Paiement simule', idPaiement: p.insertId, montantPaye: montants[0], simulation: true } };
});
const payerEcheance = action(async (req, conn) => {
    demo();
    const [ids] = await conn.query('SELECT p.idReservation FROM echeance e JOIN paiement p ON p.idPaiement=e.idPaiement WHERE e.idEcheance=?', [req.params.id]);
    if (!ids.length)
        erreur(404, 'Echeance introuvable');
    const [r] = await conn.query('SELECT * FROM reservation WHERE idReservation=? AND idClient=? FOR UPDATE', [ids[0].idReservation, req.user.idUtilisateur]);
    if (!r.length)
        erreur(404, 'Echeance introuvable');
    if (r[0].statut !== 'confirmee')
        erreur(409, 'Reservation non confirmee');
    const [e] = await conn.query('SELECT * FROM echeance WHERE idEcheance=? FOR UPDATE', [req.params.id]);
    if (e[0].statut !== 'en_attente')
        erreur(409, 'Echeance deja traitee');
    await conn.query("UPDATE echeance SET statut='payee' WHERE idEcheance=?", [req.params.id]);
    await commission(conn, req.params.id, Number(e[0].montant));
    await conn.query("UPDATE paiement SET statut='paye' WHERE idPaiement=? AND NOT EXISTS (SELECT 1 FROM echeance WHERE idPaiement=? AND statut<>'payee')", [e[0].idPaiement, e[0].idPaiement]);
    return { data: { message: 'Echeance payee (simulation)' } };
});
const mesPaiements = action(async (req, conn) => { const [rows] = await conn.query('SELECT p.*,e.idEcheance,e.dateEcheance,e.montant AS montantEcheance,e.statut AS statutEcheance FROM paiement p JOIN reservation r ON r.idReservation=p.idReservation JOIN echeance e ON e.idPaiement=p.idPaiement WHERE r.idClient=?', [req.user.idUtilisateur]); return { data: rows }; });
const rembourser = action(async (req, conn) => {
    demo(); const [p] = await conn.query('SELECT * FROM paiement WHERE idPaiement=? FOR UPDATE', [req.params.id]); if (!p.length || p[0].statut !== 'remboursement_demande')
        erreur(409, 'Remboursement indisponible'); await conn.query("UPDATE paiement SET statut='rembourse' WHERE idPaiement=?", [req.params.id]); await conn.query("UPDATE commission SET statut='annulee' WHERE idEcheance IN (SELECT idEcheance FROM echeance WHERE idPaiement=?)", [req.params.id]); await conn.query("UPDATE echeance SET statut=IF(statut='payee','remboursee','annulee') WHERE idPaiement=?", [req.params.id]); return { data: { message: 'Remboursement simule' } };
});
module.exports = { payer, payerEcheance, mesPaiements, rembourser };

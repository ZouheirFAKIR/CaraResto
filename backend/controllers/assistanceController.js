// Support et assistance, formulaire "Ecrivez-nous" 
const { action, erreur } = require("../services/transaction");
const { emailValide, telephoneValide, texte } = require("../services/validation");
const { envoyerEmail } = require("../services/email");

const SUJETS = ["Réservation", "Paiement", "Panne ou problème technique", "Autre"];

const creer = action(async (req, conn) => {
    const nomComplet = texte(req.body.nomComplet);
    const email = texte(req.body.email);
    const telephone = texte(req.body.telephone);
    const sujet = req.body.sujet || "Autre";
    const message = texte(req.body.message);
    const { consentement, idReservation } = req.body;

    if (!nomComplet || nomComplet.length > 150) erreur(400, "Indiquez votre nom complet", "nomComplet");
    if (!emailValide(email)) erreur(400, "Adresse e-mail invalide", "email");
    if (telephone && !telephoneValide(telephone)) erreur(400, "Numéro de téléphone invalide", "telephone");
    if (!SUJETS.includes(sujet)) erreur(400, "Sujet invalide", "sujet");
    if (!message) erreur(400, "Décrivez votre demande", "message");
    if (consentement !== true)
        erreur(400, "Vous devez accepter la politique de confidentialité", "consentement");

    let idClient = null,
        idRes = null;
    if (req.user && req.user.role === "client") {
        idClient = req.user.idUtilisateur;
        if (idReservation) {
            const [r] = await conn.query(
                "SELECT idReservation FROM reservation WHERE idReservation = ? AND idClient = ?",
                [idReservation, idClient]
            );
            if (!r.length) erreur(404, "Réservation introuvable", "idReservation");
            idRes = r[0].idReservation;
        }
    }
    // Demande enregistree dans la base
    const [r] = await conn.query(
        `
        INSERT INTO demande_assistance (sujet, description, idClient, idReservation, nomComplet, email, telephone, dateConsentement)
        VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
        [sujet, message, idClient, idRes, nomComplet, email, telephone || null]
    );
    // E-mail de confirmation qui resume la demande
    await envoyerEmail(
        email,
        "Votre demande au support Cara’Resto",
        `Bonjour ${nomComplet},\n\nNous avons bien reçu votre demande (n° ${r.insertId}).\nSujet : ${sujet}\nMessage : ${message}\n\nNous vous répondons sous 24 heures.`
    );
    return {
        status: 201,
        data: { message: "Merci ! Votre message a bien été envoyé.", idDemande: r.insertId }
    };
});

const liste = action(async (req, conn) => {
    const role = req.user.role;
    const filtre =
        role === "client" ? " WHERE idClient = ?" : role === "technicien" ? " WHERE idTechnicien = ?" : "";
    const [r] = await conn.query(
        "SELECT idDemande, dateCreation, sujet, nomComplet, email, telephone, description, statut, idReservation, idTechnicien, dateCloture FROM demande_assistance" +
            filtre +
            " ORDER BY dateCreation DESC",
        filtre ? [req.user.idUtilisateur] : []
    );
    return { data: r };
});

const affecter = action(async (req, conn) => {
    const { idTechnicien } = req.body;
    const [t] = await conn.query(
        "SELECT idUtilisateur FROM utilisateur WHERE idUtilisateur = ? AND role = 'technicien' AND statutCompte = 'actif'",
        [idTechnicien]
    );
    if (!t.length) erreur(400, "Technicien invalide", "idTechnicien");
    const [r] = await conn.query(
        "UPDATE demande_assistance SET idTechnicien = ?, idAdministrateur = ?, statut = 'en_cours' WHERE idDemande = ? AND statut <> 'cloturee'",
        [idTechnicien, req.user.idUtilisateur, req.params.id]
    );
    if (!r.affectedRows) erreur(404, "Demande introuvable ou clôturée");
    return { data: { message: "Demande affectée" } };
});

const cloturer = action(async (req, conn) => {
    const tech = req.user.role === "technicien";
    const [r] = await conn.query(
        "UPDATE demande_assistance SET statut = 'cloturee', dateCloture = NOW() WHERE idDemande = ? AND statut <> 'cloturee'" +
            (tech ? " AND idTechnicien = ?" : ""),
        tech ? [req.params.id, req.user.idUtilisateur] : [req.params.id]
    );
    if (!r.affectedRows) erreur(404, "Demande introuvable");
    return { data: { message: "Demande clôturée" } };
});

module.exports = { creer, liste, affecter, cloturer };

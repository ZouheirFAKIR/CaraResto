// Page Contact (p.12-13)
const { action, erreur } = require("../services/transaction");
const { emailValide, telephoneValide, texte } = require("../services/validation");
const { envoyerEmail } = require("../services/email");

const SUJETS = {
    projet: "Projet de location",
    devis: "Devis pour plusieurs caravanes",
    partenariat: "Partenariat",
    autre: "Autre"
};

const creer = action(async (req, conn) => {
    const nomComplet = texte(req.body.nomComplet);
    const email = texte(req.body.email);
    const telephone = texte(req.body.telephone);
    const message = texte(req.body.message);
    const { sujet, acceptation } = req.body;

    if (!nomComplet || nomComplet.length > 150) erreur(400, "Indiquez votre nom complet", "nomComplet"); // RG1
    if (!emailValide(email)) erreur(400, "Adresse e-mail invalide", "email"); // RG2
    if (telephone && !telephoneValide(telephone)) erreur(400, "Numéro de téléphone invalide", "telephone"); // RG3
    if (!SUJETS[sujet]) erreur(400, "Choisissez un sujet", "sujet"); // RG4
    if (!message) erreur(400, "Décrivez votre demande", "message"); // RG5
    if (message.length > 1000) erreur(400, "1 000 caractères au maximum", "message");
    if (acceptation !== true)
        erreur(400, "Vous devez accepter l’utilisation de vos informations", "acceptation"); // RG6

    // RG7
    const [r] = await conn.query(
        "INSERT INTO demande_contact (nomComplet, email, telephone, sujet, message, dateConsentement) VALUES (?, ?, ?, ?, ?, NOW())",
        [nomComplet, email, telephone || null, sujet, message]
    );
    await envoyerEmail(
        email,
        "Votre message à Cara’Resto",
        `Bonjour ${nomComplet},\n\nNous avons bien reçu votre message (${SUJETS[sujet]}). Nous vous répondons sous 24 heures.`
    );
    return {
        status: 201,
        data: {
            message: "Merci ! Votre message a bien été envoyé. Nous vous répondons sous 24 heures.",
            idContact: r.insertId
        }
    };
});

module.exports = { creer };

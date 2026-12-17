// Mot de passe oublie (p.48-49)
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const { action, erreur } = require("../services/transaction");
const { emailValide, conditionMotDePasse, texte } = require("../services/validation");
const { envoyerEmail } = require("../services/email");

const hash = t => crypto.createHash("sha256").update(t).digest("hex");
const MESSAGE_ENVOI = "Si un compte existe avec cette adresse, un lien de réinitialisation vous a été envoyé";

// Ecran 1 : demande du lien
const motDePasseOublie = action(async (req, conn) => {
    const email = texte(req.body.email).toLowerCase();
    const confirmation = texte(req.body.confirmationEmail).toLowerCase();
    if (!email) erreur(400, "Ce champ est obligatoire", "email");
    if (!emailValide(email)) erreur(400, "Veuillez saisir une adresse e-mail valide", "email");
    if (!confirmation) erreur(400, "Ce champ est obligatoire", "confirmationEmail");
    // RG1
    if (email !== confirmation) erreur(400, "Les adresses e-mail ne correspondent pas", "confirmationEmail");

    const jeton = crypto.randomBytes(32).toString("hex");
    // RG2.1 : lien valable 30 minutes
    const [r] = await conn.query(
        "UPDATE utilisateur SET resetHash=?, resetExpiration=DATE_ADD(NOW(), INTERVAL 30 MINUTE) WHERE email=? AND statutCompte <> 'supprime'",
        [hash(jeton), email]
    );
    await conn.query("INSERT INTO demande_reinitialisation (email, resultat) VALUES (?, ?)", [
        email,
        r.affectedRows ? "lien_envoye" : "compte_inconnu"
    ]);

    if (r.affectedRows) {
        const lien = `${process.env.FRONTEND_URL || "http://localhost:5173"}/reinitialisation?jeton=${jeton}`;
        await envoyerEmail(
            email,
            "Réinitialisation de votre mot de passe Cara’Resto",
            `Pour choisir un nouveau mot de passe, ouvrez ce lien (valable 30 minutes) :\n${lien}`
        );
    }
    // RG2 : meme message que le compte existe ou non. Le jeton n'est JAMAIS renvoye ici.
    return { data: { message: MESSAGE_ENVOI } };
});

// Ecran 2 : choix du nouveau mot de passe
const reinitialiser = action(async (req, conn) => {
    const { jeton, motDePasse, confirmationMotDePasse } = req.body;
    if (typeof jeton !== "string" || !/^[0-9a-f]{64}$/.test(jeton))
        erreur(400, "Ce lien n’est pas valide. Faites une nouvelle demande");
    if (!motDePasse) erreur(400, "Ce champ est obligatoire", "motDePasse");

    const [r] = await conn.query(
        "SELECT idUtilisateur, email, motDePasseHash, resetExpiration > NOW() AS valide FROM utilisateur WHERE resetHash=? FOR UPDATE",
        [hash(jeton)]
    );
    if (!r.length) erreur(400, "Ce lien n’est pas valide. Faites une nouvelle demande");
    const u = r[0];
    // RG3
    if (!Number(u.valide)) {
        await conn.query(
            "UPDATE demande_reinitialisation SET resultat='lien_expire' WHERE email=? AND resultat='lien_envoye'",
            [u.email]
        );
        erreur(400, "Ce lien a expiré. Faites une nouvelle demande");
    }
    // RG4 : regle commune et different de l'ancien
    const condition = conditionMotDePasse(motDePasse);
    if (condition) erreur(400, condition, "motDePasse");
    if (await bcrypt.compare(motDePasse, u.motDePasseHash))
        erreur(400, "Le nouveau mot de passe doit être différent de l’ancien", "motDePasse");
    if (motDePasse !== confirmationMotDePasse)
        erreur(400, "Les mots de passe ne correspondent pas", "confirmationMotDePasse");

    // RG5 : enregistre chiffre
    await conn.query(
        "UPDATE utilisateur SET motDePasseHash=?, resetHash=NULL, resetExpiration=NULL WHERE idUtilisateur=?",
        [await bcrypt.hash(motDePasse, 12), u.idUtilisateur]
    );
    await conn.query(
        "UPDATE session SET dateRevocation=NOW() WHERE idUtilisateur=? AND dateRevocation IS NULL",
        [u.idUtilisateur]
    );
    await conn.query(
        "UPDATE demande_reinitialisation SET resultat='lien_utilise' WHERE email=? AND resultat='lien_envoye'",
        [u.email]
    );
    await conn.query("INSERT INTO tentative_connexion (email, resultat) VALUES (?, 'deblocage')", [u.email]);
    return { data: { message: "Mot de passe modifié. Vous pouvez vous connecter." } };
});

module.exports = { motDePasseOublie, reinitialiser };

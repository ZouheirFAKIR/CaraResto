// Envoi des e-mails du site (bienvenue, confirmation, recu, lien de reinitialisation).
// Le cahier des charges cite un outil d'envoi (exemple : Brevo, p.38) sans le choisir.
// Tant qu'aucun outil n'est branche, les e-mails sont ecrits dans la console du serveur
// en developpement uniquement (jamais renvoyes dans la reponse de l'API).
async function envoyerEmail(destinataire, sujet, texte) {
    if (process.env.NODE_ENV === "production") {
        console.warn(`[email] Aucun outil d'envoi configure : e-mail "${sujet}" non envoye.`);
        return false;
    }
    console.log(`\n[email simule] A : ${destinataire}\nSujet : ${sujet}\n${texte}\n`);
    return true;
}

module.exports = { envoyerEmail };

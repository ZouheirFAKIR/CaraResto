// Back office : suivi des connexions (p.44), gestion des comptes (p.46-47),
// demandes de reinitialisation (p.49)
const { action, erreur } = require("../services/transaction");

// Tableau des tentatives, filtrable par date, adresse e-mail et resultat (p.44)
const connexions = action(async (req, conn) => {
    const { email, resultat, date } = req.query;
    let sql = `SELECT t.idTentative, t.email, t.dateTentative, t.resultat, t.appareil, t.adresseIp,
        (SELECT COUNT(*) FROM tentative_connexion t2 WHERE t2.email = t.email AND t2.resultat = 'identifiants_incorrects'
           AND t2.idTentative <= t.idTentative
           AND t2.idTentative > COALESCE((SELECT MAX(t3.idTentative) FROM tentative_connexion t3 WHERE t3.email = t.email
               AND t3.resultat IN ('reussie','deblocage') AND t3.idTentative < t.idTentative), 0)) AS nombreEchecs
        FROM tentative_connexion t WHERE 1 = 1`;
    const params = [];
    if (email) {
        sql += " AND t.email LIKE ?";
        params.push("%" + email + "%");
    }
    if (resultat) {
        sql += " AND t.resultat = ?";
        params.push(resultat);
    }
    if (date) {
        sql += " AND DATE(t.dateTentative) = ?";
        params.push(date);
    }
    sql += " ORDER BY t.dateTentative DESC LIMIT 500";
    const [r] = await conn.query(sql, params);
    return { data: r };
});

// Le mot de passe n'est jamais renvoye (p.44, p.49)
const comptes = action(async (req, conn) => {
    const [r] =
        await conn.query(`SELECT idUtilisateur, nom, prenom, telephone, profil, email, role, dateCreation,
        statutCompte, dateAcceptation, dernierContact FROM utilisateur ORDER BY dateCreation DESC`);
    return { data: r };
});

const changerStatut = action(async (req, conn) => {
    const { statut } = req.body;
    if (!["actif", "suspendu", "supprime"].includes(statut)) erreur(400, "Statut invalide", "statut");
    const [u] = await conn.query(
        "SELECT idUtilisateur, email, role FROM utilisateur WHERE idUtilisateur = ? FOR UPDATE",
        [req.params.id]
    );
    if (!u.length) erreur(404, "Compte introuvable");
    if (u[0].idUtilisateur === req.user.idUtilisateur)
        erreur(409, "Vous ne pouvez pas modifier votre propre compte ici");
    if (statut === "supprime") {
        // Suppression : donnees personnelles effacees, factures conservees (p.47)
        await conn.query(
            `UPDATE utilisateur SET statutCompte = 'supprime', nom = 'Supprimé', prenom = 'Compte',
            email = CONCAT('supprime-', idUtilisateur, '@cararesto.invalid'), telephone = NULL, motDePasseHash = '!'
            WHERE idUtilisateur = ?`,
            [req.params.id]
        );
    } else {
        await conn.query("UPDATE utilisateur SET statutCompte = ? WHERE idUtilisateur = ?", [
            statut,
            req.params.id
        ]);
    }
    if (statut !== "actif")
        await conn.query(
            "UPDATE session SET dateRevocation = NOW() WHERE idUtilisateur = ? AND dateRevocation IS NULL",
            [req.params.id]
        );
    return { data: { message: "Statut du compte modifié" } };
});

// Debloquer un compte (p.44)
const debloquer = action(async (req, conn) => {
    const [u] = await conn.query("SELECT email FROM utilisateur WHERE idUtilisateur = ?", [req.params.id]);
    if (!u.length) erreur(404, "Compte introuvable");
    await conn.query("INSERT INTO tentative_connexion (email, resultat) VALUES (?, 'deblocage')", [
        u[0].email
    ]);
    return { data: { message: "Compte débloqué" } };
});

// Fermer les sessions ouvertes (p.44)
const fermerSessions = action(async (req, conn) => {
    const [r] = await conn.query(
        "UPDATE session SET dateRevocation = NOW() WHERE idUtilisateur = ? AND dateRevocation IS NULL",
        [req.params.id]
    );
    return { data: { message: `${r.affectedRows} session(s) fermée(s)` } };
});

// Historique des demandes de reinitialisation + nombre sur 24 h (p.49)
const reinitialisations = action(async (req, conn) => {
    const [r] = await conn.query(`SELECT d.idDemande, d.email, d.dateDemande, d.resultat,
        (SELECT COUNT(*) FROM demande_reinitialisation d2 WHERE d2.email = d.email
           AND d2.dateDemande > DATE_SUB(NOW(), INTERVAL 24 HOUR)) AS demandes24h
        FROM demande_reinitialisation d ORDER BY d.dateDemande DESC LIMIT 500`);
    return { data: r };
});

module.exports = { connexions, comptes, changerStatut, debloquer, fermerSessions, reinitialisations };

// Durees de conservation (p.35, p.39-40 RG16 ; Charte p.6)
// - compte sans contact depuis 3 ans : rendu anonyme (factures gardees 10 ans)
// - demandes d'assistance : supprimees 2 ans apres leur cloture
const db = require("../config/db");

async function appliquerConservation() {
    try {
        const [p] = await db.query(
            "SELECT conservationCompteAns, conservationAssistanceAns FROM parametre_societe WHERE idParametre = 1"
        );
        const ansCompte = p[0]?.conservationCompteAns || 3;
        const ansAssistance = p[0]?.conservationAssistanceAns || 2;
        const [a] = await db.query(
            `UPDATE utilisateur SET statutCompte = 'supprime', nom = 'Supprimé', prenom = 'Compte',
            email = CONCAT('supprime-', idUtilisateur, '@cararesto.invalid'), telephone = NULL, motDePasseHash = '!'
            WHERE role = 'client' AND statutCompte <> 'supprime' AND dernierContact < DATE_SUB(NOW(), INTERVAL ? YEAR)`,
            [ansCompte]
        );
        const [b] = await db.query(
            `DELETE FROM demande_assistance
            WHERE statut = 'cloturee' AND dateCloture < DATE_SUB(NOW(), INTERVAL ? YEAR)`,
            [ansAssistance]
        );
        if (a.affectedRows || b.affectedRows)
            console.log(
                `[conservation] ${a.affectedRows} compte(s) anonymisé(s), ${b.affectedRows} demande(s) supprimée(s)`
            );
    } catch (e) {
        console.error("[conservation]", e.message);
    }
}

module.exports = { appliquerConservation };

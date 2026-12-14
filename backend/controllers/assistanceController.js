const { action, erreur } = require('../services/transaction');
const creer = action(async (req, conn) => {
    const { sujet, description, idReservation } = req.body;
    if (typeof sujet !== 'string' || !sujet.trim() || sujet.length > 150 || typeof description !== 'string' || !description.trim())
        erreur(400, 'Donnees invalides');
    if (idReservation) {
        const [r] = await conn.query('SELECT idReservation FROM reservation WHERE idReservation=? AND idClient=?', [idReservation, req.user.idUtilisateur]);
        if (!r.length)
            erreur(404, 'Reservation introuvable');
    }
    const [r] = await conn.query('INSERT INTO demande_assistance (sujet,description,idClient,idReservation) VALUES (?,?,?,?)', [sujet, description, req.user.idUtilisateur, idReservation || null]);
    return { status: 201, data: { idDemande: r.insertId } };
});
const liste = action(async (req, conn) => { const role = req.user.role; const filtre = role === 'client' ? ' WHERE idClient=?' : role === 'technicien' ? ' WHERE idTechnicien=?' : ''; const [r] = await conn.query('SELECT * FROM demande_assistance' + filtre, filtre ? [req.user.idUtilisateur] : []); return { data: r }; });
const affecter = action(async (req, conn) => { const { idTechnicien } = req.body; const [t] = await conn.query("SELECT idUtilisateur FROM utilisateur WHERE idUtilisateur=? AND role='technicien' AND statutCompte='actif'", [idTechnicien]); if (!t.length)
    erreur(400, 'Technicien invalide'); const [r] = await conn.query("UPDATE demande_assistance SET idTechnicien=?,idAdministrateur=?,statut='en_cours' WHERE idDemande=? AND statut<>'cloturee'", [idTechnicien, req.user.idUtilisateur, req.params.id]); if (!r.affectedRows)
    erreur(404, 'Demande introuvable ou cloturee'); return { data: { message: 'Demande affectee' } }; });
const cloturer = action(async (req, conn) => { const tech = req.user.role === 'technicien'; const [r] = await conn.query("UPDATE demande_assistance SET statut='cloturee',dateCloture=NOW() WHERE idDemande=? AND statut<>'cloturee'" + (tech ? ' AND idTechnicien=?' : ''), tech ? [req.params.id, req.user.idUtilisateur] : [req.params.id]); if (!r.affectedRows)
    erreur(404, 'Demande introuvable'); return { data: { message: 'Demande cloturee' } }; });
module.exports = { creer, liste, affecter, cloturer };

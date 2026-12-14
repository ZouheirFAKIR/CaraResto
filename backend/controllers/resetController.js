const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { action, erreur } = require('../services/transaction');
const hash = t => crypto.createHash('sha256').update(t).digest('hex');
const oublier = action(async (req, conn) => {
    if (process.env.NODE_ENV === 'production')
    erreur(503, 'Service email non configure');
    const { email } = req.body;
    if (typeof email !== 'string')
        erreur(400, 'Email invalide');
    const token = crypto.randomBytes(32).toString('hex');
    const [r] = await conn.query('UPDATE utilisateur SET resetHash=?,resetExpiration=DATE_ADD(NOW(),INTERVAL 30 MINUTE) WHERE email=?', [hash(token), email]);
    return { data: { message: 'Demande traitee (simulation locale)', ...(r.affectedRows ? { tokenTest: token } : {}) } };
});
const reset = action(async (req, conn) => { const { token, motDePasse } = req.body; if (typeof token !== 'string' || typeof motDePasse !== 'string' || motDePasse.length < 8 || Buffer.byteLength(motDePasse) > 72)
    erreur(400, 'Donnees invalides'); const [r] = await conn.query('SELECT idUtilisateur FROM utilisateur WHERE resetHash=? AND resetExpiration>NOW() FOR UPDATE', [hash(token)]); if (!r.length)
    erreur(400, 'Lien invalide ou expire'); const id = r[0].idUtilisateur; await conn.query('UPDATE utilisateur SET motDePasseHash=?,resetHash=NULL,resetExpiration=NULL,tentatives=0,bloqueJusqua=NULL WHERE idUtilisateur=?', [await bcrypt.hash(motDePasse, 12), id]); await conn.query('UPDATE session SET dateRevocation=NOW() WHERE idUtilisateur=? AND dateRevocation IS NULL', [id]); return { data: { message: 'Mot de passe modifie' } }; });
module.exports = { oublier, reset };

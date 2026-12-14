const { action, erreur } = require('../services/transaction');
const { dateValide } = require('../services/regles');
const verifier = action(async (req, conn) => { const [r] = await conn.query('SELECT code,typeReduction,valeurReduction FROM code_promo WHERE code=? AND actif=TRUE AND CURDATE() BETWEEN dateDebutValidite AND dateExpiration', [req.params.code]); if (!r.length)
    erreur(404, 'Code promo invalide'); return { data: r[0] }; });
const liste = action(async (req, conn) => { const [r] = await conn.query('SELECT * FROM code_promo'); return { data: r }; });
const creer = action(async (req, conn) => { const { code, typeReduction, valeurReduction, dateDebutValidite, dateExpiration } = req.body; if (typeof code !== 'string' || code.length < 3 || code.length > 20 || !['pourcentage', 'fixe'].includes(typeReduction) || !Number.isFinite(valeurReduction) || valeurReduction <= 0 || (typeReduction === 'pourcentage' && valeurReduction > 100) || !dateValide(dateDebutValidite) || !dateValide(dateExpiration) || dateExpiration < dateDebutValidite)
    erreur(400, 'Donnees invalides'); const [r] = await conn.query('INSERT INTO code_promo (code,typeReduction,valeurReduction,dateDebutValidite,dateExpiration) VALUES (?,?,?,?,?)', [code, typeReduction, valeurReduction, dateDebutValidite, dateExpiration]); return { status: 201, data: { idCodePromo: r.insertId } }; });
const desactiver = action(async (req, conn) => { const [r] = await conn.query('UPDATE code_promo SET actif=FALSE WHERE idCodePromo=?', [req.params.id]); if (!r.affectedRows)
    erreur(404, 'Code introuvable'); return { data: { message: 'Code desactive' } }; });
module.exports = { verifier, liste, creer, desactiver };

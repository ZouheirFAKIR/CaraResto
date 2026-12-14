const { action, erreur } = require('../services/transaction');
const liste = action(async (req, conn) => { const [r] = await conn.query('SELECT * FROM sponsor'); return { data: r }; });
const creer = action(async (req, conn) => { const { nom } = req.body; if (typeof nom !== 'string' || !nom.trim() || nom.length > 100)
    erreur(400, 'Nom invalide'); const [r] = await conn.query('INSERT INTO sponsor (nom) VALUES (?)', [nom]); return { status: 201, data: { idSponsor: r.insertId } }; });
const commissions = action(async (req, conn) => { const [r] = await conn.query('SELECT c.*,s.nom AS sponsor FROM commission c JOIN sponsor s ON s.idSponsor=c.idSponsor'); return { data: r }; });
module.exports = { liste, creer, commissions };

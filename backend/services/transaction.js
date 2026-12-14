const db = require('../config/db');
function erreur(status, message) { throw Object.assign(new Error(message), { status }); }
function action(fn) {
    return async (req, res) => {
        let conn;
        try {
            conn = await db.getConnection();
            await conn.beginTransaction();
            const result = await fn(req, conn);
            await conn.commit();
            res.status(result.status || 200).json(result.data);
        }
        catch (e) {
            if (conn)
                await conn.rollback();
            if (!e.status)
                console.error(e.message);
            res.status(e.status || 500).json({ message: e.status ? e.message : 'Erreur serveur' });
        }
        finally {
            if (conn)
                conn.release();
        }
    };
}
module.exports = { action, erreur };

const db = require("../config/db");

// Erreur metier : status HTTP, message exact du cahier des charges,
// et champ concerne (pour afficher le message sous le champ, p.30 RG12).
function erreur(status, message, champ) {
    throw Object.assign(new Error(message), { status, champ });
}

function action(fn, messageServeur = "Un problème est survenu. Réessayez.") {
    return async (req, res) => {
        let conn;
        try {
            conn = await db.getConnection();
            await conn.beginTransaction();
            const result = await fn(req, conn);
            await conn.commit();
            res.status(result.status || 200).json(result.data);
        } catch (e) {
            if (conn) await conn.rollback().catch(() => {});
            if (!e.status) console.error(e);
            res.status(e.status || 500).json(
                e.status
                    ? { message: e.message, ...(e.champ ? { champ: e.champ } : {}) }
                    : { message: messageServeur }
            );
        } finally {
            if (conn) conn.release();
        }
    };
}
module.exports = { action, erreur };

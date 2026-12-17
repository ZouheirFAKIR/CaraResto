const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/db");

// Recherche la session active correspondant au jeton (null si absente)
async function chercherSession(jeton) {
    const decoded = jwt.verify(jeton, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    const jetonHash = crypto.createHash("sha256").update(jeton).digest("hex");

    // RG3 p.44 : session de 30 jours si "Rester connecte",
    // sinon deconnexion automatique apres 30 minutes sans action
    const [sessions] = await db.query(
        `
        SELECT s.idSession, u.idUtilisateur, u.nom, u.prenom, u.email,
               u.telephone, u.profil, u.role, u.statutCompte
        FROM session s
        JOIN utilisateur u ON s.idUtilisateur = u.idUtilisateur
        WHERE s.jetonHash = ?
        AND s.idUtilisateur = ?
        AND s.dateRevocation IS NULL
        AND s.dateExpiration > NOW()
        AND (s.resterConnecte = TRUE OR s.derniereActivite > DATE_SUB(NOW(), INTERVAL 30 MINUTE))
    `,
        [jetonHash, decoded.idUtilisateur]
    );

    return sessions[0] || null;
}

async function verifierConnexion(req, res, next) {
    try {
        const authorization = req.headers.authorization;
        if (!authorization || !authorization.startsWith("Bearer ")) {
            return res.status(401).json({ message: "Authentification requise" });
        }

        const session = await chercherSession(authorization.split(" ")[1]);
        if (!session) {
            return res.status(401).json({ message: "Session expirée. Veuillez vous reconnecter." });
        }
        if (session.statutCompte !== "actif") {
            return res.status(403).json({ message: "Compte suspendu, contactez l’administrateur" });
        }

        await db.query("UPDATE session SET derniereActivite = NOW() WHERE idSession = ?", [
            session.idSession
        ]);
        await db.query("UPDATE utilisateur SET dernierContact = NOW() WHERE idUtilisateur = ?", [
            session.idUtilisateur
        ]);
        req.user = session;
        next();
    } catch (error) {
        if (["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(error.name)) {
            return res.status(401).json({ message: "Session expirée. Veuillez vous reconnecter." });
        }
        res.status(500).json({ message: "Un problème est survenu. Réessayez." });
    }
}

// Connexion facultative : formulaires ouverts aux visiteurs (Support, Contact)
async function connexionFacultative(req, res, next) {
    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith("Bearer ")) return next();
    try {
        const session = await chercherSession(authorization.split(" ")[1]);
        if (session && session.statutCompte === "actif") req.user = session;
    } catch (e) {
        /* jeton invalide : on continue comme visiteur */
    }
    next();
}

function verifierRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: "Authentification requise" });
        }
        if (!roles.includes(req.user.role)) {
            // p.24 RG8.2
            return res.status(403).json({
                message:
                    roles.includes("administrateur") && roles.length === 1
                        ? "Accès refusé : droits d’administration requis"
                        : "Accès refusé"
            });
        }
        next();
    };
}

module.exports = { verifierConnexion, connexionFacultative, verifierRole };

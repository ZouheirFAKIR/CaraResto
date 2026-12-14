const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/db");

async function authenticate(req, res, next) {
    try {
        const authorization = req.headers.authorization;

        // Verification de la presence du token
        if (!authorization ||
            !authorization.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Authentification requise"
            });
        }

        const token = authorization.split(" ")[1];

        // Verification du JWT
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );

        // Hashage du token
        const jetonHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Verification de la session
        const [sessions] = await db.query(`
            SELECT
                s.idSession,
                u.idUtilisateur,
                u.nom,
                u.prenom,
                u.email,
                u.role,
                u.statutCompte
            FROM session s
            JOIN utilisateur u
                ON s.idUtilisateur = u.idUtilisateur
            WHERE s.jetonHash = ?
            AND s.idUtilisateur = ?
            AND s.dateRevocation IS NULL
            AND s.dateExpiration > NOW()
            AND (s.resterConnecte=TRUE OR s.derniereActivite > DATE_SUB(NOW(), INTERVAL 30 MINUTE))
        `, [jetonHash, decoded.idUtilisateur]);

        if (sessions.length === 0) {
            return res.status(401).json({
                message: "Session invalide ou expiree"
            });
        }

        if (sessions[0].statutCompte !== "actif") {
            return res.status(403).json({
                message: "Compte indisponible"
            });
        }

        await db.query("UPDATE session SET derniereActivite=NOW() WHERE idSession=?",[sessions[0].idSession]);
        req.user = sessions[0];

        next();

    } catch (error) {
        if (error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError" ||
            error.name === "NotBeforeError") {
            return res.status(401).json({
                message: "Token invalide ou expire"
            });
        }

        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

function authorize(...roles) {
    return (req, res, next) => {

        if (!req.user) {
            return res.status(401).json({
                message: "Authentification requise"
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Acces interdit"
            });
        }

        next();
    };
}

module.exports = {
    authenticate,
    authorize
};

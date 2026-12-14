const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const db = require("../config/db");
const bcrypt = require("bcrypt");

async function register(req, res) {
    try {
        const {
            nom,
            prenom,
            email,
            telephone,
            motDePasse
        } = req.body;

        // Validation des champs
        if (![nom, prenom, email, telephone, motDePasse].every(v => typeof v === "string") || !nom || !prenom || !email ||
            !telephone || !motDePasse) {
            return res.status(400).json({
                message: "Tous les champs sont obligatoires"
            });
        }

        // Validation du telephone
        if (!/^[0-9]{10}$/.test(telephone)) {
            return res.status(400).json({
                message: "Numero de telephone invalide"
            });
        }

        // Validation de l'email
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                message: "Email invalide"
            });
        }

        // Validation du mot de passe
        if (motDePasse.length < 8 ||
            Buffer.byteLength(motDePasse, "utf8") > 72) {
            return res.status(400).json({
                message: "Mot de passe invalide"
            });
        }

        // Verification de l'email
        const [users] = await db.query(
            "SELECT idUtilisateur FROM utilisateur WHERE email = ?",
            [email]
        );

        if (users.length > 0) {
            return res.status(409).json({
                message: "Cet email est deja utilise"
            });
        }

        // Hashage du mot de passe
        const motDePasseHash = await bcrypt.hash(
            motDePasse, 12
        );

        // Creation du compte
        await db.query(`
            INSERT INTO utilisateur
            (nom, prenom, email, telephone,
             motDePasseHash, role)
            VALUES (?, ?, ?, ?, ?, 'client')
        `, [
            nom,
            prenom,
            email,
            telephone,
            motDePasseHash
        ]);

        res.status(201).json({
            message: "Compte cree avec succes"
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Cet email est deja utilise"
            });
        }

        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

async function login(req, res) {
    try {
        const { email, motDePasse, rememberMe } = req.body;

        // Validation des champs
        if (typeof email !== "string" ||
            typeof motDePasse !== "string" ||
            !email || !motDePasse) {
            return res.status(400).json({
                message: "Email et mot de passe obligatoires"
            });
        }

        // Recherche de l'utilisateur
        const [users] = await db.query(
            "SELECT * FROM utilisateur WHERE email = ?",
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Identifiants incorrects"
            });
        }

        const user = users[0];

        if (user.bloqueJusqua && new Date(user.bloqueJusqua) > new Date()) return res.status(429).json({ message: 'Trop de tentatives. Reessayez dans 15 minutes.' });
        // Verification du mot de passe
        const passwordValid = await bcrypt.compare(
            motDePasse,
            user.motDePasseHash
        );

        if (!passwordValid) {
            const n = user.bloqueJusqua ? 1 : user.tentatives + 1;
            await db.query('UPDATE utilisateur SET tentatives=?,bloqueJusqua=IF(? >= 3,DATE_ADD(NOW(),INTERVAL 15 MINUTE),NULL) WHERE idUtilisateur=?', [n, n, user.idUtilisateur]);
            if (n >= 3) return res.status(429).json({ message: 'Trop de tentatives. Reessayez dans 15 minutes.' });
            return res.status(401).json({
                message: "Identifiants incorrects"
            });
        }

        // Verification du statut du compte
        if (user.statutCompte !== "actif") {
            return res.status(403).json({
                message: "Compte indisponible"
            });
        }

        await db.query("UPDATE utilisateur SET tentatives=0,bloqueJusqua=NULL WHERE idUtilisateur=?", [user.idUtilisateur]);
        // Duree de la session
        const duree = rememberMe === true
            ? 30 * 24 * 60 * 60
            : 24 * 60 * 60;

        // Generation du token JWT
        const token = jwt.sign(
            {
                idUtilisateur: user.idUtilisateur,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: duree,
                jwtid: crypto.randomUUID(),
                algorithm: "HS256"
            }
        );

        // Hashage du token
        const jetonHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Creation de la session
        await db.query(`
            INSERT INTO session
            (jetonHash, dateExpiration, idUtilisateur, resterConnecte)
            VALUES (?, DATE_ADD(NOW(), INTERVAL ? SECOND), ?, ?)
        `, [
            jetonHash,
            duree,
            user.idUtilisateur, rememberMe === true
        ]);

        // Reponse
        res.status(200).json({
            message: "Connexion reussie",
            token,
            utilisateur: {
                idUtilisateur: user.idUtilisateur,
                nom: user.nom,
                prenom: user.prenom,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

function getProfile(req, res) {
    const {
        idUtilisateur,
        nom,
        prenom,
        email,
        role
    } = req.user;

    res.status(200).json({
        idUtilisateur,
        nom,
        prenom,
        email,
        role
    });
}

async function logout(req, res) {
    try {
        await db.query(`
            UPDATE session
            SET dateRevocation = NOW()
            WHERE idSession = ?
        `, [req.user.idSession]);

        res.status(200).json({
            message: "Deconnexion reussie"
        });

    } catch (error) {
        res.status(500).json({
            message: "Erreur serveur"
        });
    }
}

module.exports = {
    register,
    login,
    getProfile,
    logout
};

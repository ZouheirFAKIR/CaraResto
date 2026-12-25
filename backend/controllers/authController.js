// Connexion, creation de compte, deconnexion
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const db = require("../config/db");
const {
    emailValide,
    telephoneValide,
    nomValide,
    conditionMotDePasse,
    texte
} = require("../services/validation");
const { envoyerEmail } = require("../services/email");

const OBLIGATOIRE = "Ce champ est obligatoire";
const PROFILS = ["individuel", "restaurateur", "plusieurs"];
const HASH_FICTIF = bcrypt.hashSync("compte-inexistant", 12);

function erreurChamp(res, status, champ, message) {
    return res.status(status).json({ message, champ });
}

function infosAppareil(req) {
    return {
        appareil: String(req.headers["user-agent"] || "").slice(0, 255),
        ip: String(req.ip || "").slice(0, 64)
    };
}

async function journaliser(email, resultat, req) {
    const { appareil, ip } = infosAppareil(req);
    await db.query(
        "INSERT INTO tentative_connexion (email, resultat, appareil, adresseIp) VALUES (?, ?, ?, ?)",
        [email, resultat, appareil, ip]
    );
}

// Apres 3 echecs de suite, connexion bloquee 15 minutes.
// Le calcul se fait par adresse e-mail, que le compte existe ou non.
async function estBloque(email) {
    const [rows] = await db.query(
        `
        SELECT resultat, dateTentative > DATE_SUB(NOW(), INTERVAL 15 MINUTE) AS recent
        FROM tentative_connexion
        WHERE email = ? AND resultat <> 'compte_bloque'
        ORDER BY dateTentative DESC, idTentative DESC
        LIMIT 3
    `,
        [email]
    );
    return (
        rows.length === 3 &&
        rows.every(r => r.resultat === "identifiants_incorrects") &&
        Number(rows[0].recent) === 1
    );
}

async function creerSession(user, resterConnecte) {
    // Rester connecte : 30 jours ; sinon jeton de 24 h, avec deconnexion
    // automatique apres 30 minutes sans action
    const duree = resterConnecte ? 30 * 24 * 60 * 60 : 24 * 60 * 60;
    const jeton = jwt.sign({ idUtilisateur: user.idUtilisateur, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: duree,
        jwtid: crypto.randomUUID(),
        algorithm: "HS256"
    });
    const jetonHash = crypto.createHash("sha256").update(jeton).digest("hex");
    await db.query(
        `
        INSERT INTO session (jetonHash, dateExpiration, idUtilisateur, resterConnecte)
        VALUES (?, DATE_ADD(NOW(), INTERVAL ? SECOND), ?, ?)
    `,
        [jetonHash, duree, user.idUtilisateur, resterConnecte]
    );
    await db.query("UPDATE utilisateur SET dernierContact = NOW() WHERE idUtilisateur = ?", [
        user.idUtilisateur
    ]);
    return jeton;
}

function profilPublic(user) {
    return {
        idUtilisateur: user.idUtilisateur,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        telephone: user.telephone,
        profil: user.profil,
        role: user.role
    };
}

// ---------- Creation de compte ----------
async function inscription(req, res) {
    try {
        const nom = texte(req.body.nom);
        const prenom = texte(req.body.prenom);
        const email = texte(req.body.email).toLowerCase();
        const telephone = texte(req.body.telephone);
        const { motDePasse, profil, acceptation } = req.body;

        // Champ obligatoire vide
        for (const [champ, valeur] of [
            ["nom", nom],
            ["prenom", prenom],
            ["telephone", telephone],
            ["profil", profil],
            ["email", email],
            ["motDePasse", motDePasse]
        ]) {
            if (!valeur) return erreurChamp(res, 400, champ, OBLIGATOIRE);
        }
        if (!nomValide(nom))
            return erreurChamp(res, 400, "nom", "Indiquez votre nom (lettres uniquement, 2 à 50 caractères)");
        if (!nomValide(prenom))
            return erreurChamp(
                res,
                400,
                "prenom",
                "Indiquez votre prénom (lettres uniquement, 2 à 50 caractères)"
            );
        if (!telephoneValide(telephone))
            return erreurChamp(
                res,
                400,
                "telephone",
                "Veuillez saisir un numéro de téléphone valide (10 chiffres)"
            );
        if (!PROFILS.includes(profil)) return erreurChamp(res, 400, "profil", OBLIGATOIRE);
        if (!emailValide(email))
            return erreurChamp(res, 400, "email", "Veuillez saisir une adresse e-mail valide");
        // Condition du mot de passe qui manque
        const condition = conditionMotDePasse(motDePasse);
        if (condition) return erreurChamp(res, 400, "motDePasse", condition);
        // Case d'acceptation
        if (acceptation !== true)
            return erreurChamp(
                res,
                400,
                "acceptation",
                "Vous devez accepter les informations légales et la politique de confidentialité"
            );

        const [users] = await db.query("SELECT idUtilisateur FROM utilisateur WHERE email = ?", [email]);
        if (users.length > 0)
            return erreurChamp(res, 409, "email", "Un compte existe déjà avec cette adresse");

        // Mot de passe enregistre chiffre
        const motDePasseHash = await bcrypt.hash(motDePasse, 12);
        const [result] = await db.query(
            `
            INSERT INTO utilisateur (nom, prenom, email, telephone, profil, motDePasseHash, role, dateAcceptation)
            VALUES (?, ?, ?, ?, ?, ?, 'client', NOW())
        `,
            [nom, prenom, email, telephone, profil, motDePasseHash]
        );

        const user = {
            idUtilisateur: result.insertId,
            nom,
            prenom,
            email,
            telephone,
            profil,
            role: "client"
        };

        // E-mail de bienvenue, puis l'utilisateur arrive dans son espace client
        await envoyerEmail(
            email,
            "Bienvenue sur Cara’Resto",
            `Bonjour ${prenom},\n\nVotre compte Cara’Resto est créé. Vous pouvez dès maintenant réserver une caravane.`
        );
        const jeton = await creerSession(user, false);

        res.status(201).json({
            message: "Votre compte a bien été créé.",
            jeton,
            utilisateur: profilPublic(user)
        });
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return erreurChamp(res, 409, "email", "Un compte existe déjà avec cette adresse");
        }
        console.error(error);
        res.status(500).json({ message: "Un problème est survenu. Réessayez." });
    }
}

// ---------- Connexion ----------
async function connexion(req, res) {
    try {
        const email = texte(req.body.email).toLowerCase();
        const { motDePasse, resterConnecte } = req.body;

        if (!email) return erreurChamp(res, 400, "email", OBLIGATOIRE);
        if (typeof motDePasse !== "string" || !motDePasse)
            return erreurChamp(res, 400, "motDePasse", OBLIGATOIRE);
        if (!emailValide(email))
            return erreurChamp(res, 400, "email", "Veuillez saisir une adresse e-mail valide");

        // Blocage (meme comportement pour une adresse inconnue)
        if (await estBloque(email)) {
            await journaliser(email, "compte_bloque", req);
            return res
                .status(429)
                .json({
                    message:
                        "Après 3 échecs de suite, la connexion est bloquée pendant 15 minutes. Réessayez plus tard."
                });
        }

        const [users] = await db.query(
            "SELECT * FROM utilisateur WHERE email = ? AND statutCompte <> 'supprime'",
            [email]
        );
        const user = users[0];
        // bcrypt est execute meme si le compte n'existe pas (meme temps de reponse)
        const hash = user ? user.motDePasseHash : HASH_FICTIF;
        const passwordValid = await bcrypt.compare(motDePasse, hash);

        if (!user || !passwordValid) {
            await journaliser(email, "identifiants_incorrects", req);
            if (await estBloque(email)) {
                return res
                    .status(429)
                    .json({
                        message:
                            "Après 3 échecs de suite, la connexion est bloquée pendant 15 minutes. Réessayez plus tard."
                    });
            }
            // Meme message si l'adresse est inconnue ou le mot de passe faux
            return res.status(401).json({ message: "Identifiants incorrects" });
        }

        // Compte suspendu, aucune session creee
        if (user.statutCompte !== "actif") {
            await journaliser(email, "compte_suspendu", req);
            return res.status(403).json({ message: "Compte suspendu, contactez l’administrateur" });
        }

        await journaliser(email, "reussie", req);
        const jeton = await creerSession(user, resterConnecte === true);

        res.status(200).json({ message: "Connexion réussie", jeton, utilisateur: profilPublic(user) });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Un problème est survenu. Réessayez." });
    }
}

function profil(req, res) {
    res.status(200).json(profilPublic(req.user));
}

// ---------- Deconnexion ----------
async function deconnexion(req, res) {
    try {
        await db.query("UPDATE session SET dateRevocation = NOW() WHERE idSession = ?", [req.user.idSession]);
        res.status(200).json({ message: "Vous êtes bien déconnecté(e)" });
    } catch (error) {
        res.status(500).json({ message: "Un problème est survenu. Réessayez." });
    }
}

module.exports = { inscription, connexion, profil, deconnexion };

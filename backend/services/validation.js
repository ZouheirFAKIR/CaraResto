// Regles communes a toutes les interfaces (cahier des charges p.50)

// Adresse e-mail : contient @ et un point apres (p.50, p.27, p.33)
function emailValide(email) {
    return (
        typeof email === "string" && email.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    );
}

// Telephone : exactement 10 chiffres (p.12, p.27, p.45)
function telephoneValide(tel) {
    return typeof tel === "string" && /^[0-9]{10}$/.test(tel);
}

// Prenom / nom : lettres uniquement, 2 a 50 caracteres (p.27)
function nomValide(nom) {
    return (
        typeof nom === "string" &&
        /^[A-Za-zÀ-ÖØ-öø-ÿ' -]{2,50}$/.test(nom.trim()) &&
        /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(nom)
    );
}

// Mot de passe : au moins 8 caracteres, une majuscule, une minuscule,
// un chiffre et un caractere special (p.50). Renvoie la condition qui manque.
function conditionMotDePasse(mdp) {
    if (typeof mdp !== "string" || mdp.length < 8)
        return "Le mot de passe doit contenir au moins 8 caractères";
    if (Buffer.byteLength(mdp, "utf8") > 72)
        return "Le mot de passe est trop long (72 caractères au maximum)";
    if (!/[A-Z]/.test(mdp)) return "Le mot de passe doit contenir une majuscule";
    if (!/[a-z]/.test(mdp)) return "Le mot de passe doit contenir une minuscule";
    if (!/[0-9]/.test(mdp)) return "Le mot de passe doit contenir un chiffre";
    if (!/[^A-Za-z0-9]/.test(mdp)) return "Le mot de passe doit contenir un caractère spécial";
    return null;
}

function texte(v) {
    return typeof v === "string" ? v.trim() : "";
}

module.exports = { emailValide, telephoneValide, nomValide, conditionMotDePasse, texte };

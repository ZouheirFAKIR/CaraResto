// Informations affichees sur la page Politique de confidentialite (p.38-41)
const { action, erreur } = require("../services/transaction");
const { emailValide, texte } = require("../services/validation");
const { dateValide } = require("../services/regles");

const FORMES = ["SARL", "SARL AU", "SA"]; // RG4
const PRESTATAIRE = "Centre Monétique Interbancaire"; // RG6
const IDENTIFICATION = [
    "nomSociete",
    "formeJuridique",
    "capital",
    "villeRegistre",
    "numeroRegistre",
    "identifiantCommun",
    "adresse"
];
const DUREES = [
    "conservationCompteAns",
    "conservationComptableAns",
    "conservationAssistanceAns",
    "conservationProspectionAns",
    "dureeCookiesMois",
    "delaiReponseJours"
];

// RG1, RG5, RG10 : la page ne peut pas etre publiee s'il manque une information
function manquants(p) {
    const m = IDENTIFICATION.filter(k => p[k] === null || p[k] === undefined || p[k] === "");
    if (!p.numeroDeclaration) m.push("numeroDeclaration");
    for (const k of ["hebergeur", "outilEmail", "emailContact", "dateMiseAJour"]) if (!p[k]) m.push(k);
    for (const k of DUREES) if (!p[k]) m.push(k);
    return m;
}

const lirePublic = action(async (req, conn) => {
    const [r] = await conn.query("SELECT * FROM parametre_societe WHERE idParametre = 1");
    const p = r[0] || {};
    const m = manquants(p);
    return { data: { ...p, publiable: m.length === 0, manquants: m } };
});

const modifier = action(async (req, conn) => {
    const b = req.body;
    const p = {
        nomSociete: texte(b.nomSociete) || null,
        formeJuridique: b.formeJuridique || null,
        capital: b.capital === "" || b.capital === null || b.capital === undefined ? null : Number(b.capital),
        villeRegistre: texte(b.villeRegistre) || null,
        numeroRegistre: texte(b.numeroRegistre) || null,
        identifiantCommun: texte(b.identifiantCommun) || null,
        adresse: texte(b.adresse) || null,
        numeroDeclaration: texte(b.numeroDeclaration) || null,
        prestatairePaiement: texte(b.prestatairePaiement) || PRESTATAIRE,
        hebergeur: texte(b.hebergeur) || null,
        hebergeurHorsMaroc:
            b.hebergeurHorsMaroc === true || b.hebergeurHorsMaroc === 1 || b.hebergeurHorsMaroc === "1"
                ? 1
                : 0,
        outilEmail: texte(b.outilEmail) || null,
        emailContact: texte(b.emailContact) || null,
        delaiReponseJours: Number(b.delaiReponseJours ?? 30),
        dateMiseAJour: b.dateMiseAJour || null,
        conservationCompteAns: Number(b.conservationCompteAns ?? 3),
        conservationComptableAns: Number(b.conservationComptableAns ?? 10),
        conservationAssistanceAns: Number(b.conservationAssistanceAns ?? 2),
        conservationProspectionAns: Number(b.conservationProspectionAns ?? 3),
        dureeCookiesMois: Number(b.dureeCookiesMois ?? 13)
    };
    // RG2 : 15 chiffres exactement (texte, pour garder les zeros du debut)
    if (p.identifiantCommun && !/^[0-9]{15}$/.test(p.identifiantCommun))
        erreur(
            400,
            "L’identifiant commun de l’entreprise doit contenir exactement 15 chiffres",
            "identifiantCommun"
        );
    // RG3
    if (p.capital !== null && (!Number.isInteger(p.capital) || p.capital <= 0))
        erreur(400, "Le capital doit être un nombre entier positif en dirhams", "capital");
    // RG4
    if (p.formeJuridique && !FORMES.includes(p.formeJuridique))
        erreur(400, "Forme juridique invalide", "formeJuridique");
    // RG6
    if (p.prestatairePaiement !== PRESTATAIRE)
        erreur(400, `Le prestataire de paiement doit être le ${PRESTATAIRE}`, "prestatairePaiement");
    // RG8
    if (p.emailContact && !emailValide(p.emailContact))
        erreur(400, "Adresse e-mail invalide", "emailContact");
    if (p.dateMiseAJour && !dateValide(p.dateMiseAJour)) erreur(400, "Date invalide", "dateMiseAJour");
    // RG14 : un cookie ne dure jamais plus de 13 mois
    if (!Number.isInteger(p.dureeCookiesMois) || p.dureeCookiesMois < 1 || p.dureeCookiesMois > 13)
        erreur(400, "Un cookie ne dure jamais plus de 13 mois", "dureeCookiesMois");
    for (const k of DUREES) if (!Number.isInteger(p[k]) || p[k] <= 0) erreur(400, "Durée invalide", k);

    await conn.query("UPDATE parametre_societe SET ? WHERE idParametre = 1", [p]);
    const m = manquants(p);
    return {
        data: {
            message: m.length
                ? "Enregistré. La page ne peut pas encore être publiée : informations manquantes."
                : "Enregistré. La page peut être publiée.",
            manquants: m
        }
    };
});

module.exports = { lirePublic, modifier };

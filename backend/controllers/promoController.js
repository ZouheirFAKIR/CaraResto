const { action, erreur } = require("../services/transaction");

// Bouton "Appliquer" (p.29 RG5)
const verifier = action(async (req, conn) => {
    const code = String(req.params.code || "");
    if (code.length < 3 || code.length > 20) erreur(404, "Ce code n’est pas valide.", "codePromo");
    const [r] = await conn.query(
        "SELECT code, typeReduction, valeurReduction FROM code_promo WHERE code = ? AND actif = TRUE AND CURDATE() BETWEEN dateDebutValidite AND dateExpiration",
        [code]
    );
    if (!r.length) erreur(404, "Ce code n’est pas valide.", "codePromo");
    return { data: { ...r[0], message: "Code appliqué" } };
});
module.exports = { verifier };

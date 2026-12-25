const { conditionMotDePasse, emailValide, telephoneValide, nomValide } = require("../services/validation");
const { calculTotal, echeancier } = require("../services/regles");
// Regle commune des mots de passe
test("mot de passe : condition qui manque", () => {
    expect(conditionMotDePasse("Ab1!")).toMatch("8 caractères");
    expect(conditionMotDePasse("abcdefg1!")).toMatch("majuscule");
    expect(conditionMotDePasse("ABCDEFG1!")).toMatch("minuscule");
    expect(conditionMotDePasse("Abcdefgh!")).toMatch("chiffre");
    expect(conditionMotDePasse("Abcdefg1")).toMatch("caractère spécial");
    expect(conditionMotDePasse("Abcdef1!")).toBeNull();
});
test("e-mail, telephone, nom", () => {
    expect(emailValide("nom@domaine.ma")).toBe(true);
    expect(emailValide("nom@domaine")).toBe(false);
    expect(telephoneValide("0612345678")).toBe(true);
    expect(telephoneValide("061234567")).toBe(false);
    expect(nomValide("Awa")).toBe(true);
    expect(nomValide("A1")).toBe(false);
});
// Total = (jours x prix par jour) + options - remise
test("total", () => {
    expect(calculTotal(3, 350, [200], { typeReduction: "pourcentage", valeurReduction: 10 })).toEqual({
        prixLocation: 1050,
        montantOptions: 200,
        remise: 125,
        total: 1125
    });
    expect(calculTotal(2, 400, [], null).total).toBe(800);
});
test("echeancier : somme exacte", () => {
    const e = echeancier(1125, 3, 20, "2027-01-01");
    expect(e.reduce((s, x) => s + x.montant, 0)).toBeCloseTo(1125);
    expect(e[0].date).toBe("2027-01-01");
});
test("téléphone : lettres refusées", () => {
    expect(telephoneValide("06abcdefgh")).toBe(false);
});
test("nom : trop court refusé", () => {
    expect(nomValide("A")).toBe(false);
});  
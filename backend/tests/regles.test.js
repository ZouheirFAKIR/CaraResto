
const {
    dateValide,
    aujourdHui,
    jours,
    datesValides,
    repartition,
    montantRemise,
    calculTotal,
    echeancier,
    arrondi
} = require("../services/regles");

// TEST 1 : vérifier qu'une date existe réellement
test("dateValide : accepter une date correcte", () => {
    expect(dateValide("2026-02-28")).toBe(true);
});

// TEST 2 : refuser une date impossible
test("dateValide : refuser une date invalide", () => {
    expect(dateValide("2026-02-30")).toBe(false);
});

// TEST 3 : vérifier le nombre de jours avec les deux dates incluses
test("jours : calculer le nombre de jours inclusifs", () => {
    expect(jours("2026-12-20", "2026-12-22")).toBe(3);
});

// TEST 4 : vérifier qu'une réservation peut commencer aujourd'hui
test("datesValides : accepter les dates d'aujourd'hui", () => {
    const date = aujourdHui();
    expect(datesValides(date, date)).toBe(true);
});

// TEST 5 : refuser une réservation dont la date de début est passée
test("datesValides : refuser une date passée", () => {
    expect(datesValides("2020-01-01", "2020-01-03")).toBe(false);
});

// TEST 6 : répartir correctement un montant en trois échéances
test("repartition : répartir 100 DH en trois échéances", () => {
    expect(repartition(100, 3)).toEqual([33.34, 33.33, 33.33]);
});

// TEST 7 : calculer une remise de 10 %
test("montantRemise : calculer une remise de 10 %", () => {
    expect(
        montantRemise(1050, {
            typeReduction: "pourcentage",
            valeurReduction: 10
        })
    ).toBe(105);
});

// TEST 8 : ne pas dépasser le montant total avec une remise
test("montantRemise : limiter la remise au montant total", () => {
    expect(
        montantRemise(100, {
            typeReduction: "fixe",
            valeurReduction: 150
        })
    ).toBe(100);
});

// TEST 9 : calculer le prix total avec une remise
test("calculTotal : calculer le total après remise", () => {
    const resultat = calculTotal(
        3,
        350,
        [],
        { typeReduction: "pourcentage", valeurReduction: 10 }
    );

    expect(resultat.total).toBe(945);
});

// TEST 10 : calculer le prix avec des options
test("calculTotal : ajouter le prix des options", () => {
    const resultat = calculTotal(2, 100, [20, 30]);

    expect(resultat.prixLocation).toBe(200);
    expect(resultat.montantOptions).toBe(50);
    expect(resultat.total).toBe(250);
});

// TEST 11 : arrondir un montant à deux chiffres après la virgule
test("arrondi : arrondir un montant", () => {
    expect(arrondi(12.456)).toBe(12.46);
});

// TEST 12 : vérifier la création d'un échéancier
test("echeancier : créer trois échéances", () => {
    const resultat = echeancier(100, 3, 30, "2026-12-20");

    expect(resultat).toHaveLength(3);
    expect(resultat.map(e => e.montant)).toEqual([33.34, 33.33, 33.33]);
    expect(resultat[0].date).toBe("2026-12-20");
    expect(resultat[0].numero).toBe(1);
});
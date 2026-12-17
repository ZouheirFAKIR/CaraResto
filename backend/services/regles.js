function dateValide(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d = new Date(s);
    return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}
function aujourdHui() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Casablanca",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());
    const year = parts.find(p => p.type === "year").value;
    const month = parts.find(p => p.type === "month").value;
    const day = parts.find(p => p.type === "day").value;
    return `${year}-${month}-${day}`;
}
// Nombre de jours = (date de fin - date de debut) + 1 (p.28)
function jours(a, b) {
    return (Date.parse(b) - Date.parse(a)) / 86400000 + 1;
}
// Dates valides : debut pas dans le passe, fin pas avant le debut (p.29 RG1)
function datesValides(dateDebut, dateFin) {
    return dateValide(dateDebut) && dateValide(dateFin) && dateDebut >= aujourdHui() && dateFin >= dateDebut;
}
function arrondi(n) {
    return Math.round(Number(n) * 100) / 100;
}
function repartition(total, n) {
    const cents = Math.round(Number(total) * 100);
    const base = Math.floor(cents / n);
    return Array.from({ length: n }, (_, i) => (base + (i < cents % n ? 1 : 0)) / 100);
}
// Montant de la remise d'un code promo.
// Le document ne precise pas sur quelle base s'applique un pourcentage :
// ici, sur la location + les options (avant remise).
function montantRemise(base, promo) {
    if (!promo) return 0;
    const v = Number(promo.valeurReduction);
    const r = promo.typeReduction === "pourcentage" ? (base * v) / 100 : v;
    return arrondi(Math.min(base, Math.max(0, r)));
}
// Total = (nombre de jours x prix par jour) + prix des options - remise (p.30 RG11)
function calculTotal(nbJours, prixJournalier, prixOptions, promo) {
    const prixLocation = arrondi(nbJours * Number(prixJournalier));
    const montantOptions = arrondi(prixOptions.reduce((s, p) => s + Number(p), 0));
    const remiseMontant = montantRemise(prixLocation + montantOptions, promo);
    return {
        prixLocation,
        montantOptions,
        remise: remiseMontant,
        total: arrondi(prixLocation + montantOptions - remiseMontant)
    };
}
// Echeancier : le document demande le montant et la date de chaque echeance (p.28, RG6.1)
// sans fixer les dates. Choix : 1re echeance aujourd'hui, les suivantes reparties
// avant la date de debut.
function echeancier(total, n, delaiJours, debut = aujourdHui()) {
    const montants = repartition(total, n);
    return montants.map((montant, i) => {
        const d = new Date(debut + "T00:00:00Z");
        d.setUTCDate(d.getUTCDate() + Math.floor((delaiJours * i) / n));
        return { numero: i + 1, montant, date: d.toISOString().slice(0, 10) };
    });
}
module.exports = {
    dateValide,
    aujourdHui,
    jours,
    datesValides,
    repartition,
    montantRemise,
    calculTotal,
    echeancier,
    arrondi
};

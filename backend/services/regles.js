function dateValide(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s))
        return false;
    const d = new Date(s);
    return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}
function aujourdHui() {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const year = parts.find(p => p.type === 'year').value;
    const month = parts.find(p => p.type === 'month').value;
    const day = parts.find(p => p.type === 'day').value;
    return `${year}-${month}-${day}`;
}
function jours(a, b) { return (Date.parse(b) - Date.parse(a)) / 86400000 + 1; }
function repartition(total, n) {
    const cents = Math.round(Number(total) * 100);
    const base = Math.floor(cents / n);
    return Array.from({ length: n }, (_, i) => (base + (i < cents % n ? 1 : 0)) / 100);
}
function remise(total, promo) {
    if (!promo)
        return total;
    const v = Number(promo.valeurReduction);
    return Math.max(0, Math.round((total - (promo.typeReduction === 'pourcentage' ? total * v / 100 : v)) * 100) / 100);
}
module.exports = { dateValide, aujourdHui, jours, repartition, remise };

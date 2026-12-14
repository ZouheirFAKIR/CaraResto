const { dateValide, jours, repartition, remise } = require('../services/regles');
test('dates invalides', () => { expect(dateValide('2026-02-30')).toBe(false); expect(dateValide('2026-02-28')).toBe(true); });
test('jours inclusifs', () => expect(jours('2026-12-20', '2026-12-22')).toBe(3));
test('echeances exactes', () => expect(repartition(100, 3)).toEqual([33.34, 33.33, 33.33]));
test('remise', () => expect(remise(1050, { typeReduction: 'pourcentage', valeurReduction: 10 })).toBe(945));

USE cararesto;

-- Categories
INSERT INTO categorie (nom, description)
VALUES
('Snack', 'Caravane de restauration rapide'),
('Cafe', 'Caravane de boissons et cafes'),
('Creperie', 'Caravane de crepes et desserts');

-- Zones
INSERT INTO zone (nom, ville)
VALUES
('Casablanca Centre', 'Casablanca'),
('Rabat Centre', 'Rabat'),
('Marrakech Centre', 'Marrakech');

-- Caravanes
INSERT INTO caravane
(nom, description, immatriculation, statut, capacite, idCategorie, idZone)
VALUES
('Cara Snack', 'Caravane equipee pour les snacks',
 'CR-001', 'disponible', 3, 1, 1),

('Cara Cafe', 'Caravane equipee pour les cafes',
 'CR-002', 'disponible', 2, 2, 2),

('Cara Crepe', 'Caravane equipee pour les crepes',
 'CR-003', 'disponible', 2, 3, 3);

-- Equipements
INSERT INTO equipement (nom, description)
VALUES
('Refrigerateur', 'Conservation des aliments'),
('Four', 'Cuisson des aliments'),
('Machine a cafe', 'Preparation du cafe'),
('Crepiere', 'Preparation des crepes'),
('Evier', 'Nettoyage du materiel');

-- Association caravane-equipement
INSERT INTO caravane_equipement
(idCaravane, idEquipement, quantite)
VALUES
(1, 1, 1),
(1, 2, 1),
(1, 5, 1),
(2, 1, 1),
(2, 3, 1),
(2, 5, 1),
(3, 1, 1),
(3, 4, 2),
(3, 5, 1);

-- Tarifs
INSERT INTO tarif
(prixJournalier, dateDebutValidite, idCaravane)
VALUES
(350.00, CURDATE(), 1),
(450.00, CURDATE(), 2),
(500.00, CURDATE(), 3);

-- Code promotionnel
INSERT INTO code_promo
(code, typeReduction, valeurReduction,
 dateDebutValidite, dateExpiration)
VALUES
('BIENVENUE10', 'pourcentage', 10,
 CURDATE(), DATE_ADD(CURDATE(), INTERVAL 1 YEAR));

-- Sponsor
INSERT INTO sponsor (nom)
VALUES ('Partenaire Demo');

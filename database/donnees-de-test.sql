-- =====================================================================
-- Cara'Resto : données de test
-- À exécuter APRÈS cararesto.sql.
-- Les valeurs viennent du cahier des charges (caravanes, catégories, prix),
-- sauf celles marquées "À CONFIRMER", absentes de nos documents.
-- =====================================================================

SET NAMES utf8mb4;
USE cararesto;

-- Comptes de test (mots de passe à changer avant la mise en ligne)
--   administrateur : admin@cararesto.ma      / Admin@2026
--   client         : client@cararesto.ma     / Client@2026
--   technicien     : technicien@cararesto.ma / Technicien@2026
INSERT INTO utilisateur (nom, prenom, email, motDePasseHash, telephone, profil, role, dateAcceptation) VALUES
('Administrateur', 'Cara', 'admin@cararesto.ma', '$2b$12$aRXrR34M37x4sbSAP64PJ.X6JEVN7aLvWE/FBxcclL01Tj/72KQZm', '0600000001', NULL, 'administrateur', NOW()),
('Client', 'Test', 'client@cararesto.ma', '$2b$12$X1UcTEOq6DWUrjhs9qF7qOeHmGT0W8MqjsZMqf3iHoD9HrgHecnDi', '0600000002', 'individuel', 'client', NOW()),
('Technicien', 'Test', 'technicien@cararesto.ma', '$2b$12$ZHs1PRx5ZD05NXe6DBGrkebEgn0iyUqLybKuxAwtfruqp7sbKCW06', '0600000003', NULL, 'technicien', NOW());

-- Catégories (Snack, Café, Crêperie, Glacier, Autre)
INSERT INTO categorie (nom, description) VALUES
('Snack', 'Caravane de restauration rapide'),
('Café', 'Caravane de boissons et cafés'),
('Crêperie', 'Caravane de crêpes et desserts'),
('Glacier', 'Caravane de glaces'),
('Autre', 'Autre activité de restauration');

-- Zone : une seule en Version 1. Ville de lancement À CONFIRMER.
INSERT INTO zone (nom, ville) VALUES ('Casablanca Centre', 'Casablanca');

-- Les 3 caravanes du projet
INSERT INTO caravane (nom, description, immatriculation, statut, capacite, taille, photo, controleAJour, idCategorie, idZone) VALUES
('Caravane Snack S', 'Caravane de 3,5 mètres équipée pour le snack.', 'CR-001', 'disponible', 3, 'S', '/caravanes/snack.jpg', TRUE, 1, 1),
('Caravane Café M', 'Caravane de 4,5 mètres équipée pour le café.', 'CR-002', 'disponible', 2, 'M', '/caravanes/cafe.jpg', TRUE, 2, 1),
('Caravane Crêpes M', 'Caravane de 4 mètres équipée pour les crêpes.', 'CR-003', 'disponible', 2, 'M', '/caravanes/crepe.jpg', TRUE, 3, 1);

INSERT INTO equipement (nom, description) VALUES
('Plancha', 'Cuisson'),
('Friteuse', 'Cuisson'),
('Réfrigérateur', 'Conservation des aliments'),
('Machine expresso', 'Préparation du café'),
('Vitrine', 'Présentation des produits'),
('Crêpière', 'Préparation des crêpes'),
('Plan de travail', 'Préparation');

INSERT INTO caravane_equipement (idCaravane, idEquipement, quantite) VALUES
(1, 1, 1), (1, 2, 1), (1, 3, 1),
(2, 4, 1), (2, 5, 1),
(3, 6, 2), (3, 7, 1);

-- Prix par jour : Snack 350, Café 450, Crêperie 400 dirhams
INSERT INTO tarif (prixJournalier, dateDebutValidite, idCaravane) VALUES
(350.00, '2026-01-01', 1),
(450.00, '2026-01-01', 2),
(400.00, '2026-01-01', 3);

-- Options : le cahier des charges dit "prix fixe" sans donner le montant.
-- PRIX À CONFIRMER par Fati (valeurs de test).
INSERT INTO option_location (nom, prix) VALUES
('Livraison et installation', 300.00),
('Groupe électrogène', 200.00),
('Assurance renforcée', 150.00);

-- Code promo de test : 10 % de réduction
INSERT INTO code_promo (code, typeReduction, valeurReduction, dateDebutValidite, dateExpiration) VALUES
('BIENVENUE10', 'pourcentage', 10, '2026-01-01', '2027-12-31');

-- Sponsor (son identifiant va dans SPONSOR_ID du fichier .env)
INSERT INTO sponsor (nom) VALUES ('Sponsor du projet');

-- Informations de la société (page Politique de confidentialité) : à compléter dans le back office
INSERT INTO parametre_societe (idParametre) VALUES (1);

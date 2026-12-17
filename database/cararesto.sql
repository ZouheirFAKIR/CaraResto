-- =====================================================================
-- Cara'Resto : création de la base de données (MySQL 8 ou MariaDB 10.4+)
--
-- Un seul fichier : il crée la base "cararesto" (ou vide ses tables si elle existe déjà).
-- Ensuite, exécuter donnees-de-test.sql pour remplir la base.
--
-- Les tables viennent du diagramme de classes de Zouheir.
-- Règle suivie : 1 classe = 1 table, 1 attribut = 1 colonne,
-- 1 lien entre classes = 1 clé étrangère (FOREIGN KEY).
-- Les classes Client, Administrateur et Technicien héritent de Utilisateur :
-- elles sont regroupées dans la table utilisateur, avec la colonne "role".
-- =====================================================================

SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS cararesto CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cararesto;

-- On supprime les anciennes tables pour pouvoir réimporter le fichier
-- (phpMyAdmin refuse "DROP DATABASE", on supprime donc table par table)
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS parametre_societe, demande_contact, demande_assistance, commission, sponsor,
  echeance, paiement, reservation_option, reservation, option_location, code_promo, tarif,
  caravane_equipement, equipement, caravane, zone, categorie, demande_reinitialisation,
  tentative_connexion, session, utilisateur;
SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
-- 1. Comptes et connexion (Aboubakar)
-- =====================================================================

-- Utilisateur : client, administrateur ou technicien
CREATE TABLE utilisateur (
  idUtilisateur    INT AUTO_INCREMENT PRIMARY KEY,
  nom              VARCHAR(100) NOT NULL,
  prenom           VARCHAR(100) NOT NULL,
  email            VARCHAR(150) NOT NULL UNIQUE,
  motDePasseHash   VARCHAR(255) NOT NULL,          -- mot de passe chiffré avec bcrypt, jamais en clair
  telephone        VARCHAR(10) NULL,
  profil           ENUM('individuel', 'restaurateur', 'plusieurs') NULL,  -- "Vous êtes" (Créer un compte)
  role             ENUM('client', 'administrateur', 'technicien') NOT NULL DEFAULT 'client',
  statutCompte     ENUM('actif', 'suspendu', 'supprime') NOT NULL DEFAULT 'actif',
  resetHash        VARCHAR(64) NULL,               -- lien "Mot de passe oublié" (chiffré)
  resetExpiration  DATETIME NULL,                  -- le lien est valable 30 minutes
  dateCreation     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  dateAcceptation  DATETIME NULL,                  -- date d'acceptation de la politique de confidentialité
  dernierContact   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP  -- sert à la suppression au bout de 3 ans
);

-- Session : une ligne par connexion ouverte (sert à la déconnexion)
CREATE TABLE session (
  idSession         INT AUTO_INCREMENT PRIMARY KEY,
  jetonHash         VARCHAR(255) NOT NULL,         -- empreinte du jeton JWT
  dateCreation      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  dateExpiration    DATETIME NOT NULL,
  dateRevocation    DATETIME NULL,                 -- rempli quand l'utilisateur se déconnecte
  derniereActivite  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- déconnexion après 30 minutes sans action
  resterConnecte    BOOLEAN NOT NULL DEFAULT FALSE,
  idUtilisateur     INT NOT NULL,
  FOREIGN KEY (idUtilisateur) REFERENCES utilisateur (idUtilisateur)
);

-- Tentatives de connexion : blocage 15 minutes après 3 échecs, suivi dans le back office
CREATE TABLE tentative_connexion (
  idTentative    INT AUTO_INCREMENT PRIMARY KEY,
  email          VARCHAR(150) NOT NULL,
  dateTentative  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resultat       ENUM('reussie', 'identifiants_incorrects', 'compte_bloque', 'compte_suspendu', 'deblocage') NOT NULL,
  appareil       VARCHAR(255) NULL,
  adresseIp      VARCHAR(64) NULL,
  INDEX (email, dateTentative)
);

-- Demandes "Mot de passe oublié" : suivies dans le back office
CREATE TABLE demande_reinitialisation (
  idDemande    INT AUTO_INCREMENT PRIMARY KEY,
  email        VARCHAR(150) NOT NULL,
  dateDemande  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resultat     ENUM('lien_envoye', 'lien_utilise', 'lien_expire', 'compte_inconnu') NOT NULL,
  INDEX (email)
);

-- =====================================================================
-- 2. Catalogue (Khadija)
-- =====================================================================

-- Catégorie : Snack, Café, Crêperie, Glacier, Autre
CREATE TABLE categorie (
  idCategorie  INT AUTO_INCREMENT PRIMARY KEY,
  nom          VARCHAR(100) NOT NULL,
  description  TEXT NULL,
  actif        BOOLEAN NOT NULL DEFAULT TRUE
);

-- Zone géographique (une seule en Version 1)
CREATE TABLE zone (
  idZone       INT AUTO_INCREMENT PRIMARY KEY,
  nom          VARCHAR(100) NOT NULL,
  ville        VARCHAR(100) NOT NULL,
  description  TEXT NULL
);

-- Caravane
CREATE TABLE caravane (
  idCaravane       INT AUTO_INCREMENT PRIMARY KEY,
  nom              VARCHAR(100) NOT NULL,
  description      TEXT NULL,
  immatriculation  VARCHAR(50) NOT NULL UNIQUE,
  statut           ENUM('disponible', 'reservee', 'maintenance') NOT NULL DEFAULT 'disponible',
  capacite         INT NULL,
  taille           ENUM('S', 'M', 'L') NOT NULL DEFAULT 'M',
  photo            VARCHAR(255) NULL,
  controleAJour    BOOLEAN NOT NULL DEFAULT TRUE,  -- contrôle sanitaire et de sécurité à jour
  idCategorie      INT NOT NULL,
  idZone           INT NOT NULL,
  FOREIGN KEY (idCategorie) REFERENCES categorie (idCategorie),
  FOREIGN KEY (idZone) REFERENCES zone (idZone)
);

-- Équipement, et équipements de chaque caravane (table de liaison)
CREATE TABLE equipement (
  idEquipement  INT AUTO_INCREMENT PRIMARY KEY,
  nom           VARCHAR(100) NOT NULL,
  description   TEXT NULL
);

CREATE TABLE caravane_equipement (
  idCaravane    INT NOT NULL,
  idEquipement  INT NOT NULL,
  quantite      INT NOT NULL DEFAULT 1,
  PRIMARY KEY (idCaravane, idEquipement),
  FOREIGN KEY (idCaravane) REFERENCES caravane (idCaravane),
  FOREIGN KEY (idEquipement) REFERENCES equipement (idEquipement)
);

-- Tarif : prix par jour d'une caravane, sur une période
CREATE TABLE tarif (
  idTarif            INT AUTO_INCREMENT PRIMARY KEY,
  prixJournalier     DECIMAL(10, 2) NOT NULL,
  dateDebutValidite  DATE NOT NULL,
  dateFinValidite    DATE NULL,                    -- vide = toujours valable
  actif              BOOLEAN NOT NULL DEFAULT TRUE,
  idCaravane         INT NOT NULL,
  FOREIGN KEY (idCaravane) REFERENCES caravane (idCaravane)
);

-- =====================================================================
-- 3. Réservation et paiement (Khadija, Fati, Zouheir, Aboubakar)
-- =====================================================================

-- Code promo
CREATE TABLE code_promo (
  idCodePromo        INT AUTO_INCREMENT PRIMARY KEY,
  code               VARCHAR(20) NOT NULL UNIQUE,
  typeReduction      ENUM('pourcentage', 'fixe') NOT NULL,
  valeurReduction    DECIMAL(10, 2) NOT NULL,
  dateDebutValidite  DATE NOT NULL,
  dateExpiration     DATE NOT NULL,
  actif              BOOLEAN NOT NULL DEFAULT TRUE
);

-- Option de location : livraison et installation, groupe électrogène, assurance renforcée
CREATE TABLE option_location (
  idOption  INT AUTO_INCREMENT PRIMARY KEY,
  nom       VARCHAR(100) NOT NULL,
  prix      DECIMAL(10, 2) NULL,                   -- prix fixe ; vide = option pas encore proposée
  actif     BOOLEAN NOT NULL DEFAULT TRUE
);

-- Réservation
CREATE TABLE reservation (
  idReservation   INT AUTO_INCREMENT PRIMARY KEY,
  dateCreation    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  dateDebut       DATE NOT NULL,
  dateFin         DATE NOT NULL,
  lieu            VARCHAR(255) NOT NULL,           -- nom de la zone au moment de la réservation
  typeActivite    VARCHAR(30) NULL,
  statut          ENUM('en_attente', 'confirmee', 'annulee') NOT NULL DEFAULT 'en_attente',
  prixLocation    DECIMAL(10, 2) NOT NULL DEFAULT 0, -- nombre de jours x prix par jour
  montantOptions  DECIMAL(10, 2) NOT NULL DEFAULT 0,
  remise          DECIMAL(10, 2) NOT NULL DEFAULT 0, -- remise du code promo
  prixTotal       DECIMAL(10, 2) NOT NULL,
  -- informations saisies à l'étape 3 "Vos informations"
  prenom          VARCHAR(50) NULL,
  nom             VARCHAR(50) NULL,
  email           VARCHAR(150) NULL,
  telephone       VARCHAR(10) NULL,
  nomActivite     VARCHAR(100) NULL,
  remarques       VARCHAR(500) NULL,
  idClient        INT NOT NULL,
  idCaravane      INT NOT NULL,
  idZone          INT NULL,
  idCodePromo     INT NULL,
  FOREIGN KEY (idClient) REFERENCES utilisateur (idUtilisateur),
  FOREIGN KEY (idCaravane) REFERENCES caravane (idCaravane),
  FOREIGN KEY (idZone) REFERENCES zone (idZone),
  FOREIGN KEY (idCodePromo) REFERENCES code_promo (idCodePromo)
);

-- Options choisies pour une réservation (table de liaison, avec le prix payé)
CREATE TABLE reservation_option (
  idReservation  INT NOT NULL,
  idOption       INT NOT NULL,
  prix           DECIMAL(10, 2) NOT NULL,
  PRIMARY KEY (idReservation, idOption),
  FOREIGN KEY (idReservation) REFERENCES reservation (idReservation),
  FOREIGN KEY (idOption) REFERENCES option_location (idOption)
);

-- Paiement (simulé) : un paiement pour la location, puis éventuellement
-- un supplément ou une différence lors d'une modification
CREATE TABLE paiement (
  idPaiement            INT AUTO_INCREMENT PRIMARY KEY,
  montant               DECIMAL(10, 2) NOT NULL,
  nbEcheances           INT NOT NULL DEFAULT 1,    -- 1, 2 ou 3 fois
  datePaiement          DATETIME NULL,
  statut                ENUM('en_attente', 'partiel', 'paye', 'refuse', 'remboursement_demande', 'rembourse') NOT NULL DEFAULT 'en_attente',
  typePaiement          ENUM('location', 'supplement', 'difference') NOT NULL DEFAULT 'location',
  referenceTransaction  VARCHAR(150) NULL,
  idReservation         INT NOT NULL,
  FOREIGN KEY (idReservation) REFERENCES reservation (idReservation)
);

-- Échéance : 1 à 3 par paiement
CREATE TABLE echeance (
  idEcheance    INT AUTO_INCREMENT PRIMARY KEY,
  dateEcheance  DATE NOT NULL,
  montant       DECIMAL(10, 2) NOT NULL,
  statut        ENUM('en_attente', 'payee', 'remboursee', 'annulee') NOT NULL DEFAULT 'en_attente',
  idPaiement    INT NOT NULL,
  FOREIGN KEY (idPaiement) REFERENCES paiement (idPaiement)
);

-- Sponsor, et sa commission : une commission par échéance payée (0 ou 1)
CREATE TABLE sponsor (
  idSponsor  INT AUTO_INCREMENT PRIMARY KEY,
  nom        VARCHAR(100) NOT NULL,
  statut     VARCHAR(30) NOT NULL DEFAULT 'actif'
);

CREATE TABLE commission (
  idCommission  INT AUTO_INCREMENT PRIMARY KEY,
  montant       DECIMAL(10, 2) NOT NULL,
  statut        VARCHAR(30) NOT NULL DEFAULT 'en_attente',
  idEcheance    INT NOT NULL UNIQUE,
  idSponsor     INT NOT NULL,
  FOREIGN KEY (idEcheance) REFERENCES echeance (idEcheance),
  FOREIGN KEY (idSponsor) REFERENCES sponsor (idSponsor)
);

-- =====================================================================
-- 4. Support et assistance (Zakaria) et Contact (Ornella)
-- =====================================================================

CREATE TABLE demande_assistance (
  idDemande         INT AUTO_INCREMENT PRIMARY KEY,
  sujet             VARCHAR(150) NOT NULL,
  description       TEXT NOT NULL,
  nomComplet        VARCHAR(150) NULL,
  email             VARCHAR(150) NULL,
  telephone         VARCHAR(10) NULL,
  dateConsentement  DATETIME NULL,
  dateCreation      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  statut            ENUM('ouverte', 'en_cours', 'cloturee') NOT NULL DEFAULT 'ouverte',
  dateCloture       DATETIME NULL,
  idClient          INT NULL,                      -- vide si la demande vient d'un visiteur
  idAdministrateur  INT NULL,
  idTechnicien      INT NULL,
  idReservation     INT NULL,
  FOREIGN KEY (idClient) REFERENCES utilisateur (idUtilisateur),
  FOREIGN KEY (idAdministrateur) REFERENCES utilisateur (idUtilisateur),
  FOREIGN KEY (idTechnicien) REFERENCES utilisateur (idUtilisateur),
  FOREIGN KEY (idReservation) REFERENCES reservation (idReservation)
);

CREATE TABLE demande_contact (
  idContact         INT AUTO_INCREMENT PRIMARY KEY,
  nomComplet        VARCHAR(150) NOT NULL,
  email             VARCHAR(150) NOT NULL,
  telephone         VARCHAR(10) NULL,
  sujet             ENUM('projet', 'devis', 'partenariat', 'autre') NOT NULL,
  message           VARCHAR(1000) NOT NULL,
  dateConsentement  DATETIME NOT NULL,
  dateCreation      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================================
-- 5. Politique de confidentialité (Charlotte)
-- Informations officielles de la société, saisies dans le back office.
-- Une seule ligne (idParametre = 1).
-- =====================================================================

CREATE TABLE parametre_societe (
  idParametre                 INT PRIMARY KEY,
  nomSociete                  VARCHAR(150) NULL,
  formeJuridique              ENUM('SARL', 'SARL AU', 'SA') NULL,
  capital                     INT UNSIGNED NULL,
  villeRegistre               VARCHAR(100) NULL,
  numeroRegistre              VARCHAR(50) NULL,
  identifiantCommun           CHAR(15) NULL,
  adresse                     VARCHAR(255) NULL,
  numeroDeclaration           VARCHAR(50) NULL,
  prestatairePaiement         VARCHAR(150) NOT NULL DEFAULT 'Centre Monétique Interbancaire',
  hebergeur                   VARCHAR(150) NULL,
  hebergeurHorsMaroc          BOOLEAN NOT NULL DEFAULT FALSE,
  outilEmail                  VARCHAR(150) NULL,
  emailContact                VARCHAR(150) NULL,
  delaiReponseJours           INT NOT NULL DEFAULT 30,
  dateMiseAJour               DATE NULL,
  conservationCompteAns       INT NOT NULL DEFAULT 3,
  conservationComptableAns    INT NOT NULL DEFAULT 10,
  conservationAssistanceAns   INT NOT NULL DEFAULT 2,
  conservationProspectionAns  INT NOT NULL DEFAULT 3,
  dureeCookiesMois            INT NOT NULL DEFAULT 13
);

-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 12, 2026 at 07:40 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `cararesto`
--

-- --------------------------------------------------------

--
-- Table structure for table `caravane`
--

CREATE TABLE `caravane` (
  `idCaravane` int(11) NOT NULL,
  `nom` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `immatriculation` varchar(50) NOT NULL,
  `statut` varchar(30) DEFAULT 'disponible',
  `capacite` int(11) DEFAULT NULL,
  `idCategorie` int(11) NOT NULL,
  `idZone` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `caravane_equipement`
--

CREATE TABLE `caravane_equipement` (
  `idCaravane` int(11) NOT NULL,
  `idEquipement` int(11) NOT NULL,
  `quantite` int(11) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `categorie`
--

CREATE TABLE `categorie` (
  `idCategorie` int(11) NOT NULL,
  `nom` varchar(100) NOT NULL,
  `description` text DEFAULT NULL,
  `actif` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `code_promo`
--

CREATE TABLE `code_promo` (
  `idCodePromo` int(11) NOT NULL,
  `code` varchar(50) NOT NULL,
  `typeReduction` varchar(30) NOT NULL,
  `valeurReduction` decimal(10,2) NOT NULL,
  `dateDebutValidite` date NOT NULL,
  `dateExpiration` date NOT NULL,
  `actif` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `commission`
--

CREATE TABLE `commission` (
  `idCommission` int(11) NOT NULL,
  `montant` decimal(10,2) NOT NULL,
  `statut` varchar(30) DEFAULT 'en_attente',
  `idEcheance` int(11) NOT NULL,
  `idSponsor` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `demande_assistance`
--

CREATE TABLE `demande_assistance` (
  `idDemande` int(11) NOT NULL,
  `sujet` varchar(150) NOT NULL,
  `description` text NOT NULL,
  `dateCreation` datetime DEFAULT current_timestamp(),
  `statut` varchar(30) DEFAULT 'ouverte',
  `dateCloture` datetime DEFAULT NULL,
  `idClient` int(11) NOT NULL,
  `idAdministrateur` int(11) DEFAULT NULL,
  `idTechnicien` int(11) DEFAULT NULL,
  `idReservation` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `echeance`
--

CREATE TABLE `echeance` (
  `idEcheance` int(11) NOT NULL,
  `dateEcheance` date NOT NULL,
  `montant` decimal(10,2) NOT NULL,
  `statut` varchar(30) DEFAULT 'en_attente',
  `idPaiement` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `equipement`
--

CREATE TABLE `equipement` (
  `idEquipement` int(11) NOT NULL,
  `nom` varchar(100) NOT NULL,
  `description` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `paiement`
--

CREATE TABLE `paiement` (
  `idPaiement` int(11) NOT NULL,
  `montant` decimal(10,2) NOT NULL,
  `nbEcheances` int(11) NOT NULL DEFAULT 1,
  `datePaiement` datetime DEFAULT NULL,
  `statut` varchar(30) DEFAULT 'en_attente',
  `referenceTransaction` varchar(150) DEFAULT NULL,
  `idReservation` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `reservation`
--

CREATE TABLE `reservation` (
  `idReservation` int(11) NOT NULL,
  `dateCreation` datetime DEFAULT current_timestamp(),
  `dateDebut` date NOT NULL,
  `dateFin` date NOT NULL,
  `lieu` varchar(255) NOT NULL,
  `prixTotal` decimal(10,2) NOT NULL,
  `statut` varchar(30) DEFAULT 'en_attente',
  `idClient` int(11) NOT NULL,
  `idCaravane` int(11) NOT NULL,
  `idCodePromo` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `session`
--

CREATE TABLE `session` (
  `idSession` int(11) NOT NULL,
  `jetonHash` varchar(255) NOT NULL,
  `dateCreation` datetime DEFAULT current_timestamp(),
  `dateExpiration` datetime NOT NULL,
  `dateRevocation` datetime DEFAULT NULL,
  `idUtilisateur` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `sponsor`
--

CREATE TABLE `sponsor` (
  `idSponsor` int(11) NOT NULL,
  `nom` varchar(100) NOT NULL,
  `statut` varchar(30) DEFAULT 'actif'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `tarif`
--

CREATE TABLE `tarif` (
  `idTarif` int(11) NOT NULL,
  `prixJournalier` decimal(10,2) NOT NULL,
  `dateDebutValidite` date NOT NULL,
  `dateFinValidite` date DEFAULT NULL,
  `actif` tinyint(1) DEFAULT 1,
  `idCaravane` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `utilisateur`
--

CREATE TABLE `utilisateur` (
  `idUtilisateur` int(11) NOT NULL,
  `nom` varchar(100) NOT NULL,
  `prenom` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `motDePasseHash` varchar(255) NOT NULL,
  `telephone` varchar(20) DEFAULT NULL,
  `statutCompte` varchar(30) DEFAULT 'actif',
  `role` enum('client','administrateur','technicien') NOT NULL DEFAULT 'client'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `zone`
--

CREATE TABLE `zone` (
  `idZone` int(11) NOT NULL,
  `nom` varchar(100) NOT NULL,
  `ville` varchar(100) NOT NULL,
  `description` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `caravane`
--
ALTER TABLE `caravane`
  ADD PRIMARY KEY (`idCaravane`),
  ADD UNIQUE KEY `immatriculation` (`immatriculation`),
  ADD KEY `idCategorie` (`idCategorie`),
  ADD KEY `idZone` (`idZone`);

--
-- Indexes for table `caravane_equipement`
--
ALTER TABLE `caravane_equipement`
  ADD PRIMARY KEY (`idCaravane`,`idEquipement`),
  ADD KEY `idEquipement` (`idEquipement`);

--
-- Indexes for table `categorie`
--
ALTER TABLE `categorie`
  ADD PRIMARY KEY (`idCategorie`);

--
-- Indexes for table `code_promo`
--
ALTER TABLE `code_promo`
  ADD PRIMARY KEY (`idCodePromo`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indexes for table `commission`
--
ALTER TABLE `commission`
  ADD PRIMARY KEY (`idCommission`),
  ADD UNIQUE KEY `idEcheance` (`idEcheance`),
  ADD KEY `idSponsor` (`idSponsor`);

--
-- Indexes for table `demande_assistance`
--
ALTER TABLE `demande_assistance`
  ADD PRIMARY KEY (`idDemande`),
  ADD KEY `idClient` (`idClient`),
  ADD KEY `idAdministrateur` (`idAdministrateur`),
  ADD KEY `idTechnicien` (`idTechnicien`),
  ADD KEY `idReservation` (`idReservation`);

--
-- Indexes for table `echeance`
--
ALTER TABLE `echeance`
  ADD PRIMARY KEY (`idEcheance`),
  ADD KEY `idPaiement` (`idPaiement`);

--
-- Indexes for table `equipement`
--
ALTER TABLE `equipement`
  ADD PRIMARY KEY (`idEquipement`);

--
-- Indexes for table `paiement`
--
ALTER TABLE `paiement`
  ADD PRIMARY KEY (`idPaiement`),
  ADD KEY `idReservation` (`idReservation`);

--
-- Indexes for table `reservation`
--
ALTER TABLE `reservation`
  ADD PRIMARY KEY (`idReservation`),
  ADD KEY `idClient` (`idClient`),
  ADD KEY `idCaravane` (`idCaravane`),
  ADD KEY `idCodePromo` (`idCodePromo`);

--
-- Indexes for table `session`
--
ALTER TABLE `session`
  ADD PRIMARY KEY (`idSession`),
  ADD KEY `idUtilisateur` (`idUtilisateur`);

--
-- Indexes for table `sponsor`
--
ALTER TABLE `sponsor`
  ADD PRIMARY KEY (`idSponsor`);

--
-- Indexes for table `tarif`
--
ALTER TABLE `tarif`
  ADD PRIMARY KEY (`idTarif`),
  ADD KEY `idCaravane` (`idCaravane`);

--
-- Indexes for table `utilisateur`
--
ALTER TABLE `utilisateur`
  ADD PRIMARY KEY (`idUtilisateur`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `zone`
--
ALTER TABLE `zone`
  ADD PRIMARY KEY (`idZone`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `caravane`
--
ALTER TABLE `caravane`
  MODIFY `idCaravane` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `categorie`
--
ALTER TABLE `categorie`
  MODIFY `idCategorie` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `code_promo`
--
ALTER TABLE `code_promo`
  MODIFY `idCodePromo` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `commission`
--
ALTER TABLE `commission`
  MODIFY `idCommission` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `demande_assistance`
--
ALTER TABLE `demande_assistance`
  MODIFY `idDemande` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `echeance`
--
ALTER TABLE `echeance`
  MODIFY `idEcheance` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `equipement`
--
ALTER TABLE `equipement`
  MODIFY `idEquipement` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `paiement`
--
ALTER TABLE `paiement`
  MODIFY `idPaiement` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `reservation`
--
ALTER TABLE `reservation`
  MODIFY `idReservation` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `session`
--
ALTER TABLE `session`
  MODIFY `idSession` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `sponsor`
--
ALTER TABLE `sponsor`
  MODIFY `idSponsor` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `tarif`
--
ALTER TABLE `tarif`
  MODIFY `idTarif` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `utilisateur`
--
ALTER TABLE `utilisateur`
  MODIFY `idUtilisateur` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `zone`
--
ALTER TABLE `zone`
  MODIFY `idZone` int(11) NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `caravane`
--
ALTER TABLE `caravane`
  ADD CONSTRAINT `caravane_ibfk_1` FOREIGN KEY (`idCategorie`) REFERENCES `categorie` (`idCategorie`),
  ADD CONSTRAINT `caravane_ibfk_2` FOREIGN KEY (`idZone`) REFERENCES `zone` (`idZone`);

--
-- Constraints for table `caravane_equipement`
--
ALTER TABLE `caravane_equipement`
  ADD CONSTRAINT `caravane_equipement_ibfk_1` FOREIGN KEY (`idCaravane`) REFERENCES `caravane` (`idCaravane`),
  ADD CONSTRAINT `caravane_equipement_ibfk_2` FOREIGN KEY (`idEquipement`) REFERENCES `equipement` (`idEquipement`);

--
-- Constraints for table `commission`
--
ALTER TABLE `commission`
  ADD CONSTRAINT `commission_ibfk_1` FOREIGN KEY (`idEcheance`) REFERENCES `echeance` (`idEcheance`),
  ADD CONSTRAINT `commission_ibfk_2` FOREIGN KEY (`idSponsor`) REFERENCES `sponsor` (`idSponsor`);

--
-- Constraints for table `demande_assistance`
--
ALTER TABLE `demande_assistance`
  ADD CONSTRAINT `demande_assistance_ibfk_1` FOREIGN KEY (`idClient`) REFERENCES `utilisateur` (`idUtilisateur`),
  ADD CONSTRAINT `demande_assistance_ibfk_2` FOREIGN KEY (`idAdministrateur`) REFERENCES `utilisateur` (`idUtilisateur`),
  ADD CONSTRAINT `demande_assistance_ibfk_3` FOREIGN KEY (`idTechnicien`) REFERENCES `utilisateur` (`idUtilisateur`),
  ADD CONSTRAINT `demande_assistance_ibfk_4` FOREIGN KEY (`idReservation`) REFERENCES `reservation` (`idReservation`);

--
-- Constraints for table `echeance`
--
ALTER TABLE `echeance`
  ADD CONSTRAINT `echeance_ibfk_1` FOREIGN KEY (`idPaiement`) REFERENCES `paiement` (`idPaiement`);

--
-- Constraints for table `paiement`
--
ALTER TABLE `paiement`
  ADD CONSTRAINT `paiement_ibfk_1` FOREIGN KEY (`idReservation`) REFERENCES `reservation` (`idReservation`);

--
-- Constraints for table `reservation`
--
ALTER TABLE `reservation`
  ADD CONSTRAINT `reservation_ibfk_1` FOREIGN KEY (`idClient`) REFERENCES `utilisateur` (`idUtilisateur`),
  ADD CONSTRAINT `reservation_ibfk_2` FOREIGN KEY (`idCaravane`) REFERENCES `caravane` (`idCaravane`),
  ADD CONSTRAINT `reservation_ibfk_3` FOREIGN KEY (`idCodePromo`) REFERENCES `code_promo` (`idCodePromo`);

--
-- Constraints for table `session`
--
ALTER TABLE `session`
  ADD CONSTRAINT `session_ibfk_1` FOREIGN KEY (`idUtilisateur`) REFERENCES `utilisateur` (`idUtilisateur`);

--
-- Constraints for table `tarif`
--
ALTER TABLE `tarif`
  ADD CONSTRAINT `tarif_ibfk_1` FOREIGN KEY (`idCaravane`) REFERENCES `caravane` (`idCaravane`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

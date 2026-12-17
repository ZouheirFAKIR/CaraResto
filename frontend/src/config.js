// Coordonnees de contact : "points a confirmer par le groupe" (cahier des charges p.11).
// Remplacer null par les vraies valeurs (format 10 chiffres pour les numeros).
export const CONTACT = {
    telephone: null, // ex. '0522000000' - du lundi au samedi
    whatsapp: null, // ex. '0600000000' - reponse rapide
    email: null, // ex. 'contact@cararesto.ma' - reponse sous 24 heures
    urgence: null, // numero d'urgence 24 h/24, 7 j/7 (p.34 RG8)
    horaires: "du lundi au samedi"
};

export const ACTIVITES = ["Snack", "Café", "Crêperie", "Glacier", "Autre"]; // p.10 R6 ; p.27

// Tailles (p.21)
export const TAILLES = {
    S: "Petite (S, 3,5 mètres)",
    M: "Moyenne (M, 4 à 4,5 mètres)",
    L: "Grande (L, 5 mètres et plus)"
};
export const LONGUEURS = { S: "3,5 mètres", M: "4 à 4,5 mètres", L: "5 mètres et plus" };

export const PROFILS = [
    { value: "individuel", label: "Locataire individuel" },
    { value: "restaurateur", label: "Restaurateur déjà installé" },
    { value: "plusieurs", label: "Locataire de plusieurs caravanes" }
];

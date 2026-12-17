// Page Mot de passe oublié (cahier des charges d'Aboubakar, partie 3) : 2 écrans
import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import {
    useConnexion,
    useFormulaire,
    Champ,
    Message,
    emailValide,
    conditionMotDePasse
} from "../composants/commun";
import { EcranBienvenue, OBLIGATOIRE } from "./Connexion";

// Écran 1 : demander le lien de réinitialisation
export function MotDePasseOublie() {
    const formulaire = useFormulaire({ email: "", confirmationEmail: "" });
    const [confirmation, setConfirmation] = useState("");

    const envoyer = formulaire.soumettre(
        v => ({
            email: !v.email
                ? OBLIGATOIRE
                : !emailValide(v.email)
                  ? "Veuillez saisir une adresse e-mail valide"
                  : "",
            // RG1 : les deux adresses doivent être identiques
            confirmationEmail: !v.confirmationEmail
                ? OBLIGATOIRE
                : v.email.trim().toLowerCase() !== v.confirmationEmail.trim().toLowerCase()
                  ? "Les adresses e-mail ne correspondent pas"
                  : ""
        }),
        // RG2 : même message que le compte existe ou non (on ne révèle pas si un compte existe)
        async v => setConfirmation((await api("/auth/mot-de-passe-oublie", "POST", v)).message)
    );

    return (
        <EcranBienvenue>
            <h2>Mot de passe oublié</h2>
            <form onSubmit={envoyer} noValidate>
                <Champ
                    formulaire={formulaire}
                    nom="email"
                    libelle="Adresse e-mail"
                    type="email"
                    obligatoire
                    autoComplete="email"
                />
                <Champ
                    formulaire={formulaire}
                    nom="confirmationEmail"
                    libelle="Confirmer l’adresse e-mail"
                    type="email"
                    obligatoire
                />
                <Message erreur={formulaire.erreurGenerale} message={confirmation} />
                <button className="btn wide" disabled={formulaire.envoiEnCours}>
                    Envoyer le lien de réinitialisation
                </button>
                <p>
                    <Link to="/connexion">Retour à la connexion</Link>
                </p>
            </form>
        </EcranBienvenue>
    );
}

// Écran 2 : choisir un nouveau mot de passe, depuis le lien reçu par e-mail (valable 30 minutes)
export function NouveauMotDePasse() {
    const [parametres] = useSearchParams();
    const naviguer = useNavigate();
    const { afficherMessage } = useConnexion();
    const formulaire = useFormulaire({ motDePasse: "", confirmationMotDePasse: "" });

    const valider = formulaire.soumettre(
        v => ({
            motDePasse: !v.motDePasse ? OBLIGATOIRE : conditionMotDePasse(v.motDePasse) || "",
            confirmationMotDePasse:
                v.motDePasse !== v.confirmationMotDePasse ? "Les mots de passe ne correspondent pas" : ""
        }),
        async v => {
            const reponse = await api("/auth/reinitialisation", "POST", {
                ...v,
                jeton: parametres.get("jeton") || ""
            });
            // RG5 : retour à la page Connexion avec le message de confirmation
            afficherMessage({ message: reponse.message });
            naviguer("/connexion");
        }
    );

    return (
        <EcranBienvenue>
            <h2>Choisir un nouveau mot de passe</h2>
            <form onSubmit={valider} noValidate>
                <Champ
                    formulaire={formulaire}
                    nom="motDePasse"
                    libelle="Nouveau mot de passe"
                    type="password"
                    obligatoire
                    autoComplete="new-password"
                    aide="Au moins 8 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial ; différent de l’ancien"
                />
                <Champ
                    formulaire={formulaire}
                    nom="confirmationMotDePasse"
                    libelle="Confirmer le mot de passe"
                    type="password"
                    obligatoire
                    autoComplete="new-password"
                />
                <Message erreur={formulaire.erreurGenerale} />
                <button className="btn wide" disabled={formulaire.envoiEnCours}>
                    Réinitialiser mon mot de passe
                </button>
                <p>
                    <Link to="/mot-de-passe-oublie">Faire une nouvelle demande</Link>
                </p>
            </form>
        </EcranBienvenue>
    );
}

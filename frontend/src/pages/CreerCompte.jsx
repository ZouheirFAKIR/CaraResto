// Page Créer un compte (cahier des charges d'Aboubakar, partie 2)
import React from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import {
    useConnexion,
    useFormulaire,
    Champ,
    CaseACocher,
    Message,
    emailValide,
    telephoneValide,
    nomValide,
    conditionMotDePasse
} from "../composants/commun";
import { PROFILS } from "../config";
import { EcranBienvenue, memoriserConnexion, pageApresConnexion, OBLIGATOIRE } from "./Connexion";

export default function CreerCompte() {
    const { setUtilisateur } = useConnexion();
    const naviguer = useNavigate();
    const [parametres] = useSearchParams();
    const formulaire = useFormulaire({
        nom: "",
        prenom: "",
        telephone: "",
        profil: "",
        email: "",
        motDePasse: "",
        acceptation: false
    });

    const creer = formulaire.soumettre(
        v => ({
            nom: !v.nom
                ? OBLIGATOIRE
                : !nomValide(v.nom)
                  ? "Indiquez votre nom (lettres uniquement, 2 à 50 caractères)"
                  : "",
            prenom: !v.prenom
                ? OBLIGATOIRE
                : !nomValide(v.prenom)
                  ? "Indiquez votre prénom (lettres uniquement, 2 à 50 caractères)"
                  : "",
            // RG3 : 10 chiffres
            telephone: !v.telephone
                ? OBLIGATOIRE
                : !telephoneValide(v.telephone)
                  ? "Veuillez saisir un numéro de téléphone valide (10 chiffres)"
                  : "",
            profil: !v.profil ? OBLIGATOIRE : "",
            // RG2 : adresse e-mail valide (le serveur vérifie aussi qu'elle n'est pas déjà utilisée)
            email: !v.email
                ? OBLIGATOIRE
                : !emailValide(v.email)
                  ? "Veuillez saisir une adresse e-mail valide"
                  : "",
            // RG4 : règle des mots de passe
            motDePasse: !v.motDePasse ? OBLIGATOIRE : conditionMotDePasse(v.motDePasse) || "",
            // RG5 : case obligatoire, jamais cochée à l'avance
            acceptation: !v.acceptation
                ? "Vous devez accepter les informations légales et la politique de confidentialité"
                : ""
        }),
        async v => {
            const reponse = await api("/auth/inscription", "POST", { ...v, email: v.email.trim() });
            // RG6 : l'utilisateur est connecté et arrive dans son espace client
            memoriserConnexion(reponse, false, setUtilisateur);
            naviguer(pageApresConnexion(reponse.utilisateur, parametres.get("retour")));
        }
    );

    // Indique en direct la condition du mot de passe qui manque
    const conditionManquante =
        formulaire.valeurs.motDePasse && conditionMotDePasse(formulaire.valeurs.motDePasse);

    return (
        <EcranBienvenue onglet="inscription">
            <form onSubmit={creer} noValidate>
                <div className="row2">
                    <Champ
                        formulaire={formulaire}
                        nom="nom"
                        libelle="Nom"
                        obligatoire
                        autoComplete="family-name"
                    />
                    <Champ
                        formulaire={formulaire}
                        nom="prenom"
                        libelle="Prénom"
                        obligatoire
                        autoComplete="given-name"
                    />
                </div>
                <Champ
                    formulaire={formulaire}
                    nom="telephone"
                    libelle="Téléphone"
                    type="tel"
                    obligatoire
                    maxLength={10}
                    aide="Exactement 10 chiffres"
                    autoComplete="tel"
                />
                <Champ
                    formulaire={formulaire}
                    nom="profil"
                    libelle="Vous êtes"
                    obligatoire
                    choix={[{ value: "", label: "Choisir" }, ...PROFILS]}
                />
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
                    nom="motDePasse"
                    libelle="Mot de passe"
                    type="password"
                    obligatoire
                    autoComplete="new-password"
                    aide={
                        conditionManquante ||
                        "Au moins 8 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial"
                    }
                />
                <CaseACocher
                    formulaire={formulaire}
                    nom="acceptation"
                    libelle={
                        <>
                            J’accepte les informations légales et la{" "}
                            <Link to="/confidentialite" target="_blank">
                                politique de confidentialité
                            </Link>
                        </>
                    }
                />
                <Message erreur={formulaire.erreurGenerale} />
                <button className="btn wide" disabled={formulaire.envoiEnCours}>
                    {formulaire.envoiEnCours ? "Création…" : "Créer mon compte"}
                </button>
            </form>
        </EcranBienvenue>
    );
}

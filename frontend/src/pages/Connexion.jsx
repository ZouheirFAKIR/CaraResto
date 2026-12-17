// Page Connexion (cahier des charges d'Aboubakar, partie 1)
import React from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useConnexion, useFormulaire, Champ, CaseACocher, Message, emailValide } from "../composants/commun";

export const OBLIGATOIRE = "Ce champ est obligatoire";

// Écran « Bienvenue » avec la photo à droite, commun à Connexion, Créer un compte et Mot de passe oublié
export function EcranBienvenue({ onglet, children }) {
    return (
        <main className="wrap auth-layout">
            <div className="panel">
                <h1>Bienvenue</h1>
                <p>Identifiez-vous pour réserver une caravane et suivre vos locations</p>
                {onglet && (
                    <div className="tabs" role="tablist">
                        <Link
                            role="tab"
                            aria-selected={onglet === "connexion"}
                            className={onglet === "connexion" ? "active" : ""}
                            to="/connexion"
                        >
                            Se connecter
                        </Link>
                        <Link
                            role="tab"
                            aria-selected={onglet === "inscription"}
                            className={onglet === "inscription" ? "active" : ""}
                            to="/inscription"
                        >
                            Créer un compte
                        </Link>
                    </div>
                )}
                {children}
            </div>
            <aside className="auth-art">
                <img src="/login.webp" alt="Caravane de restauration" />
                <p>Votre caravane, à vos dates</p>
            </aside>
        </main>
    );
}

// Garde le jeton et l'utilisateur dans le navigateur :
// localStorage si « Rester connecté » (gardé après fermeture), sinon sessionStorage
export function memoriserConnexion(reponse, resterConnecte, setUtilisateur) {
    for (const stockage of [localStorage, sessionStorage]) {
        stockage.removeItem("jeton");
        stockage.removeItem("utilisateur");
    }
    const stockage = resterConnecte ? localStorage : sessionStorage;
    stockage.setItem("jeton", reponse.jeton);
    stockage.setItem("utilisateur", JSON.stringify(reponse.utilisateur));
    setUtilisateur(reponse.utilisateur);
}

// Après connexion : retour à la page demandée (par exemple la réservation choisie),
// sinon espace client (client) ou back office (administrateur)
export function pageApresConnexion(utilisateur, retour) {
    if (retour && retour.startsWith("/") && !retour.startsWith("//")) return retour;
    return utilisateur.role === "administrateur" ? "/administration" : "/mes-reservations";
}

export default function Connexion() {
    const { setUtilisateur } = useConnexion();
    const naviguer = useNavigate();
    const [parametres] = useSearchParams();
    const formulaire = useFormulaire({ email: "", motDePasse: "", resterConnecte: false });

    const seConnecter = formulaire.soumettre(
        v => ({
            // RG1.1 et RG1.2 : champs vides ou adresse mal écrite
            email: !v.email
                ? OBLIGATOIRE
                : !emailValide(v.email)
                  ? "Veuillez saisir une adresse e-mail valide"
                  : "",
            motDePasse: !v.motDePasse ? OBLIGATOIRE : ""
        }),
        async v => {
            // Le serveur vérifie le mot de passe, le blocage après 3 échecs et le compte suspendu
            const reponse = await api("/auth/connexion", "POST", {
                email: v.email.trim(),
                motDePasse: v.motDePasse,
                resterConnecte: v.resterConnecte
            });
            memoriserConnexion(reponse, v.resterConnecte, setUtilisateur);
            naviguer(pageApresConnexion(reponse.utilisateur, parametres.get("retour")));
        }
    );

    return (
        <EcranBienvenue onglet="connexion">
            <form onSubmit={seConnecter} noValidate>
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
                    autoComplete="current-password"
                />
                <CaseACocher formulaire={formulaire} nom="resterConnecte" libelle="Rester connecté" />
                <p>
                    <Link to="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
                </p>
                <Message erreur={formulaire.erreurGenerale} />
                <button className="btn wide" disabled={formulaire.envoiEnCours}>
                    {formulaire.envoiEnCours ? "Connexion…" : "Se connecter"}
                </button>
            </form>
        </EcranBienvenue>
    );
}

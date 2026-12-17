// Page Contact (cahier des charges d'Ornella)
import React, { useState } from "react";
import { api } from "../api";
import {
    useFormulaire,
    Champ,
    CaseACocher,
    Message,
    CoordonneesContact,
    emailValide,
    telephoneValide,
    useConnexion
} from "../composants/commun";

const SUJETS = [
    { value: "", label: "Choisir un sujet" },
    { value: "projet", label: "Projet de location" },
    { value: "devis", label: "Devis pour plusieurs caravanes" },
    { value: "partenariat", label: "Partenariat" },
    { value: "autre", label: "Autre" }
];

export default function Contact() {
    const { utilisateur } = useConnexion();
    const vide = {
        nomComplet: utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : "",
        email: utilisateur?.email || "",
        telephone: utilisateur?.telephone || "",
        sujet: "",
        message: "",
        acceptation: false
    };
    const formulaire = useFormulaire(vide);
    const [confirmation, setConfirmation] = useState("");

    const envoyer = formulaire.soumettre(
        v => ({
            nomComplet: !v.nomComplet.trim() ? "Indiquez votre nom complet" : "", // RG1
            email: !emailValide(v.email) ? "Adresse e-mail invalide" : "", // RG2
            telephone: v.telephone && !telephoneValide(v.telephone) ? "Numéro de téléphone invalide" : "", // RG3
            sujet: !v.sujet ? "Choisissez un sujet" : "", // RG4
            message: !v.message.trim() ? "Décrivez votre demande" : "", // RG5
            acceptation: !v.acceptation ? "Vous devez accepter l’utilisation de vos informations" : "" // RG6
        }),
        async v => {
            const r = await api("/contact", "POST", { ...v, telephone: v.telephone || undefined });
            setConfirmation(r.message); // RG7
            formulaire.setValeurs(vide); // les champs sont vidés
        }
    );

    return (
        <main className="wrap section two-cols">
            <div>
                <span className="eyebrow">Contact</span>
                <h1>Parlons de votre projet</h1>
                <p>
                    Envoyez une demande à notre équipe commerciale : projet de location, devis, partenariat.
                    Pour une panne ou une question technique, utilisez la page{" "}
                    <a href="/assistance">Assistance</a>.
                </p>
                <CoordonneesContact />
            </div>
            <form className="panel" onSubmit={envoyer} noValidate>
                <Champ
                    formulaire={formulaire}
                    nom="nomComplet"
                    libelle="Nom complet"
                    obligatoire
                    autoComplete="name"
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
                    nom="telephone"
                    libelle="Téléphone"
                    type="tel"
                    aide="10 chiffres (facultatif)"
                    maxLength={10}
                    autoComplete="tel"
                />
                <Champ
                    formulaire={formulaire}
                    nom="sujet"
                    libelle="Votre demande"
                    choix={SUJETS}
                    obligatoire
                />
                <Champ
                    formulaire={formulaire}
                    nom="message"
                    libelle="Votre message"
                    type="textarea"
                    maxLength={1000}
                    obligatoire
                    aide={`${formulaire.valeurs.message.length} / 1 000 caractères`}
                />
                <CaseACocher
                    formulaire={formulaire}
                    nom="acceptation"
                    libelle={
                        <>
                            J’accepte que mes informations soient utilisées pour traiter ma demande (voir la{" "}
                            <a href="/confidentialite">politique de confidentialité</a>).
                        </>
                    }
                />
                <Message erreur={formulaire.erreurGenerale} message={confirmation} />
                <button className="btn" disabled={formulaire.envoiEnCours}>
                    {formulaire.envoiEnCours ? "Envoi…" : "Envoyer mon message"}
                </button>
            </form>
        </main>
    );
}

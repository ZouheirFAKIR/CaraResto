// Page Mon profil : ouverte depuis le menu du prénom dans le header (cahier des charges de Zouheir)
import React from "react";
import { Link } from "react-router-dom";
import { useConnexion } from "../composants/commun";
import { PROFILS } from "../config";

export default function MonProfil() {
    const { utilisateur } = useConnexion();
    return (
        <main className="wrap section narrow">
            <h1>Mon profil</h1>
            <dl className="infos">
                <dt>Prénom</dt>
                <dd>{utilisateur.prenom}</dd>
                <dt>Nom</dt>
                <dd>{utilisateur.nom}</dd>
                <dt>Adresse e-mail</dt>
                <dd>{utilisateur.email}</dd>
                <dt>Téléphone</dt>
                <dd>{utilisateur.telephone || "—"}</dd>
                {utilisateur.profil && (
                    <>
                        <dt>Vous êtes</dt>
                        <dd>{PROFILS.find(p => p.value === utilisateur.profil)?.label}</dd>
                    </>
                )}
            </dl>
            <p>
                Pour modifier vos informations, <Link to="/contact">contactez-nous</Link>.
            </p>
        </main>
    );
}

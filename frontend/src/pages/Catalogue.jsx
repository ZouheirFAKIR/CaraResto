// Page Catalogue « Nos caravanes » (cahier des charges de Khadija)
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useDonnees, useFormulaire, Champ, Message, aujourdhui } from "../composants/commun";
import CarteCaravane from "../composants/CarteCaravane";
import { ACTIVITES, TAILLES } from "../config";

const CRITERES = ["categorie", "taille", "zone", "date"];

export default function Catalogue() {
    // Les critères choisis sont gardés dans l'adresse : /catalogue?categorie=Snack&taille=S
    const [parametres, setParametres] = useSearchParams();
    const zones = useDonnees("/zones");
    const formulaire = useFormulaire({
        categorie: parametres.get("categorie") || "",
        taille: parametres.get("taille") || "",
        zone: parametres.get("zone") || "",
        date: parametres.get("date") || ""
    });
    const [liste, setListe] = useState(null);
    const [erreur, setErreur] = useState("");

    // Chaque fois que l'adresse change, on recharge les caravanes correspondant aux critères
    useEffect(() => {
        const criteres = new URLSearchParams();
        for (const k of CRITERES) if (parametres.get(k)) criteres.set(k, parametres.get(k));
        setErreur("");
        api("/caravanes" + (criteres.toString() ? "?" + criteres : ""))
            .then(setListe)
            .catch(e => {
                setListe([]);
                setErreur(e.message);
            });
    }, [parametres]);

    // RG1 : l'utilisateur choisit un ou plusieurs critères et clique sur « Filtrer »
    const filtrer = formulaire.soumettre(
        // RG1.4 : une date de début passée est refusée
        v => ({ date: v.date && v.date < aujourdhui() ? "Choisissez une date à venir" : "" }),
        async v => {
            const criteres = {};
            for (const k of CRITERES) if (v[k]) criteres[k] = v[k];
            setParametres(criteres);
        }
    );

    return (
        <main className="wrap section">
            <span className="eyebrow">Catalogue</span>
            <h1>Nos caravanes</h1>
            <form className="filters" onSubmit={filtrer} noValidate>
                <Champ
                    formulaire={formulaire}
                    nom="categorie"
                    libelle="Type d’activité"
                    choix={[{ value: "", label: "Tous" }, ...ACTIVITES.map(a => ({ value: a, label: a }))]}
                />
                <Champ
                    formulaire={formulaire}
                    nom="taille"
                    libelle="Taille"
                    choix={[
                        { value: "", label: "Toutes" },
                        ...Object.entries(TAILLES).map(([value, label]) => ({ value, label }))
                    ]}
                />
                <Champ
                    formulaire={formulaire}
                    nom="zone"
                    libelle="Localisation"
                    choix={[
                        { value: "", label: "Toutes les zones" },
                        ...(zones.donnees || []).map(z => ({ value: String(z.idZone), label: z.nom }))
                    ]}
                />
                <Champ
                    formulaire={formulaire}
                    nom="date"
                    libelle="Date de début"
                    type="date"
                    min={aujourdhui()}
                />
                <button className="btn" type="submit">
                    Filtrer
                </button>
            </form>
            <Message erreur={erreur} />
            {/* RG2 : seulement les caravanes « Disponible » ; RG3 : message si aucune ne correspond */}
            {liste &&
                !erreur &&
                (liste.length ? (
                    <div className="cards cards-4">
                        {liste.map(c => (
                            <CarteCaravane key={c.idCaravane} c={c} />
                        ))}
                    </div>
                ) : (
                    <div className="empty">
                        <p>Aucune caravane ne correspond à vos critères de recherche</p>
                    </div>
                ))}
        </main>
    );
}

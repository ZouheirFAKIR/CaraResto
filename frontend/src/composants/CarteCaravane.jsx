// Carte d'une caravane : utilisée par le Catalogue (Khadija) et la zone Z4 de l'Accueil (Ornella)
import React from "react";
import { Link } from "react-router-dom";
import { dirhams, useReserver } from "./commun";
import { LONGUEURS } from "../config";
import { MapPin, Ruler } from "lucide-react";

// Photo de la caravane, ou photo par défaut selon sa catégorie
export function photo(c) {
    if (c && c.photo) return c.photo;
    const categorie = (c?.categorie || "").toLowerCase();
    if (categorie.includes("caf")) return "/caravanes/cafe.jpg";
    if (categorie.includes("cr")) return "/caravanes/crepe.jpg";
    return "/caravanes/snack.jpg";
}

export default function CarteCaravane({ c, avecBoutonReserver = true }) {
    const reserver = useReserver();
    // Sans bouton (Accueil) : un clic ouvre le catalogue filtré sur la catégorie de la caravane
    const lien = "/catalogue?categorie=" + encodeURIComponent(c.categorie);
    return (
        <article className="card">
            <Link to={lien} className="card-photo">
                <img
                    src={photo(c)}
                    alt={`${c.nom} : caravane ${c.categorie}, ${LONGUEURS[c.taille] || ""}`}
                    loading="lazy"
                />
                <span className="tag">Disponible</span>
            </Link>
            <div className="pad">
                <small className="card-cat">{c.categorie}</small>
                <h3>{c.nom}</h3>
                <p className="card-meta">
                    <span>
                        <Ruler size={14} /> Taille {c.taille} · {LONGUEURS[c.taille]}
                    </span>
                    <span>
                        <MapPin size={14} /> {c.zone}
                    </span>
                </p>
                {c.equipementsPrincipaux?.length > 0 && (
                    <p className="equip">{c.equipementsPrincipaux.join(", ")}</p>
                )}
                <div className="card-bottom">
                    <strong>
                        {dirhams(c.prixJournalier)} <small>par jour (HT)</small>
                    </strong>
                    {avecBoutonReserver && (
                        <button
                            type="button"
                            className="btn"
                            onClick={() => reserver("/reservation/" + c.idCaravane)}
                        >
                            Réserver
                        </button>
                    )}
                </div>
            </div>
        </article>
    );
}

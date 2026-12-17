// Page d'accueil (cahier des charges d'Ornella)
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    useDonnees,
    useFormulaire,
    Champ,
    Message,
    CoordonneesContact,
    aujourdhui
} from "../composants/commun";
import CarteCaravane from "../composants/CarteCaravane";
import { ACTIVITES } from "../config";
import { ShieldCheck, ArrowRight } from "lucide-react";

const ETAPES = [
    // Z3 (p.7)
    ["Choisissez", "Filtrez par taille, équipements et zone, et voyez tout de suite ce qui est libre."],
    ["Adaptez", "Indiquez votre activité : l’équipement intérieur est préparé selon vos besoins."],
    ["Réservez et payez", "Réservation par un formulaire simple, paiement en 1, 2 ou 3 fois."],
    ["Travaillez sereinement", "Assistance technique en cas de panne pendant toute la location."]
];

export default function Accueil() {
    const naviguer = useNavigate();
    const zones = useDonnees("/zones");
    // Regle 1 : 3 caravanes "Disponible" a la date du jour
    const caravanes = useDonnees("/caravanes?limite=3");
    const formulaire = useFormulaire({ activite: "Snack", zone: "", date: aujourdhui() });

    // Regle 7 : recherche sans connexion ; date passee refusee
    const rechercher = formulaire.soumettre(
        v => ({
            date: !v.date || v.date < aujourdhui() ? "Choisissez une date à partir d’aujourd’hui." : ""
        }),
        async v => {
            const q = new URLSearchParams({ categorie: v.activite, date: v.date });
            if (v.zone) q.set("zone", v.zone);
            naviguer("/catalogue?" + q.toString());
        }
    );

    const liste = Array.isArray(caravanes.donnees) ? caravanes.donnees : [];

    return (
        <main className="home">
            {/* Z2 - Bandeau et recherche */}
            <section className="wrap hero hero-home">
                <div className="hero-content">
                    <span className="badge">
                        <ShieldCheck size={15} /> Caravanes équipées et conformes aux normes sanitaires
                    </span>
                    <h1>Votre restaurant, là où sont vos clients.</h1>
                    <p>
                        Louez une caravane de restauration adaptée à votre activité – snack, café, crêperie… –
                        sans payer un local trop cher. Vérifiez la disponibilité en ligne, sans un seul coup
                        de fil.
                    </p>
                    <form className="search-box" onSubmit={rechercher} noValidate>
                        <Champ
                            formulaire={formulaire}
                            nom="activite"
                            libelle="Type d’activité"
                            choix={ACTIVITES.map(a => ({ value: a, label: a }))}
                        />
                        {/* Regle 5 : seulement les zones ou l'entreprise a des caravanes */}
                        <Champ
                            formulaire={formulaire}
                            nom="zone"
                            libelle="Zone"
                            choix={[
                                { value: "", label: "Choisir une zone" },
                                ...(zones.donnees || []).map(z => ({ value: String(z.idZone), label: z.nom }))
                            ]}
                        />
                        <Champ
                            formulaire={formulaire}
                            nom="date"
                            libelle="À partir du"
                            type="date"
                            min={aujourdhui()}
                        />
                        <button className="btn" type="submit">
                            Voir les disponibilités
                        </button>
                    </form>
                </div>
                <div className="hero-photo">
                    <img
                        src="/hero.webp"
                        alt="Caravane de restauration crème et verte en ville, des clients au comptoir"
                        fetchPriority="high"
                    />
                </div>
            </section>

            {/* Z3 - Comment ca marche */}
            <section className="wrap section">
                <h2>Comment ça marche</h2>
                <div className="steps">
                    {ETAPES.map(([t, d], i) => (
                        <article key={t}>
                            <b>{i + 1}</b>
                            <h3>{t}</h3>
                            <p>{d}</p>
                        </article>
                    ))}
                </div>
            </section>

            {/* Z4 - Caravanes disponibles */}
            <section className="wrap section">
                <div className="between">
                    <h2>Caravanes disponibles</h2>
                    <Link to="/catalogue">
                        Tout le catalogue <ArrowRight size={15} />
                    </Link>
                </div>
                <Message erreur={caravanes.erreur} />
                {!caravanes.chargement && !caravanes.erreur && liste.length === 0 ? (
                    <div className="empty">
                        <p>Aucune caravane libre aujourd’hui</p>
                        <Link className="btn" to="/catalogue">
                            Voir le catalogue
                        </Link>
                    </div>
                ) : (
                    <div className="cards cards-3">
                        {liste.map(c => (
                            <CarteCaravane key={c.idCaravane} c={c} avecBoutonReserver={false} />
                        ))}
                    </div>
                )}
            </section>

            {/* Z5 - Offres pour les restaurateurs */}
            <section className="wrap promo">
                <div>
                    <h2>Vous avez déjà un restaurant ?</h2>
                    <p>
                        Profitez de réductions et de codes promo, de contrats longue durée et de notre
                        programme de fidélité. Location de 2 caravanes ou plus : tarif groupé.
                    </p>
                    {/* La page des offres est prevue en Version 2 : le bouton ouvre le catalogue */}
                    <Link className="btn gold" to="/catalogue">
                        Découvrir les offres
                    </Link>
                </div>
                <img
                    src="/event.webp"
                    alt="Deux caravanes de restauration lors d’un événement en soirée"
                    loading="lazy"
                />
            </section>

            {/* Z6 - Contactez-nous */}
            <section className="contact-band">
                <div className="wrap">
                    <span className="eyebrow">Contactez-nous</span>
                    <h2>Vos idées méritent une réponse.</h2>
                    <p>
                        Une question, un besoin précis ou un projet de restauration ? Notre équipe vous répond
                        sous 24 heures.
                    </p>
                    <CoordonneesContact />
                    <Link className="btn" to="/contact">
                        Parlons de votre projet
                    </Link>
                </div>
            </section>
        </main>
    );
}

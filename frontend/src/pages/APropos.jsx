// Page À propos (cahier des charges de Zouheir)
import React from "react";
import { Link } from "react-router-dom";
import { Search, ClipboardList, MessagesSquare, Heart, Shuffle, Users } from "lucide-react";

export default function APropos() {
    return (
        <main>
            <section className="wrap hero">
                <div className="hero-content">
                    <span className="eyebrow">À propos de Cara’Resto</span>
                    <h1>Cara’Resto, la location de caravanes de restauration au Maroc</h1>
                    <p>
                        Cara’Resto est une plateforme marocaine de location de caravanes de restauration
                        équipées. Nous aidons les porteurs de projets et les restaurateurs à ouvrir un point
                        de vente mobile, adapté à leur activité, sans payer un local trop cher.
                    </p>
                    <div className="actions">
                        <a className="btn" href="#pourquoi">
                            Découvrez notre vision
                        </a>
                        <Link className="btn outline" to="/contact">
                            Parlons de votre projet
                        </Link>
                    </div>
                </div>
                <div className="hero-photo">
                    <img src="/hero.png" alt="Caravane de restauration Cara’Resto en ville" />
                </div>
            </section>

            <section className="wrap section" id="pourquoi">
                <h2>Pourquoi Cara’Resto ?</h2>
                <p>
                    Notre vision : rendre la restauration mobile accessible à tous, grâce à des caravanes
                    équipées, une réservation simple et un accompagnement pendant toute la location.
                </p>
                <div className="steps steps-3">
                    <article>
                        <i className="icon-tile">
                            <Heart />
                        </i>
                        <h3>Simplicité</h3>
                        <p>Trouver, réserver et payer sa caravane en ligne, en quelques étapes.</p>
                    </article>
                    <article>
                        <i className="icon-tile">
                            <Shuffle />
                        </i>
                        <h3>Flexibilité</h3>
                        <p>
                            Des dates et un équipement adaptés à votre activité, un paiement en 1, 2 ou 3
                            fois.
                        </p>
                    </article>
                    <article>
                        <i className="icon-tile">
                            <Users />
                        </i>
                        <h3>Proximité</h3>
                        <p>Une équipe à votre écoute et une assistance en cas de panne.</p>
                    </article>
                </div>
            </section>

            <section className="wrap section">
                <h2>Votre parcours</h2>
                <div className="steps steps-3">
                    <article>
                        <i className="icon-tile">
                            <Search />
                        </i>
                        <h3>Explorer les possibilités</h3>
                        <p>Parcourez le catalogue et les caravanes disponibles.</p>
                    </article>
                    <article>
                        <i className="icon-tile">
                            <ClipboardList />
                        </i>
                        <h3>Préciser le besoin</h3>
                        <p>Indiquez votre activité, vos dates et vos options.</p>
                    </article>
                    <article>
                        <i className="icon-tile">
                            <MessagesSquare />
                        </i>
                        <h3>Échanger sur le projet</h3>
                        <p>Notre équipe vous répond sous 24 heures.</p>
                    </article>
                </div>
                <p className="center">
                    <Link className="btn" to="/contact">
                        Parlons de votre projet
                    </Link>
                </p>
            </section>
        </main>
    );
}

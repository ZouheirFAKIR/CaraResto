// Footer commun à toutes les pages (cahier des charges de Zouheir)
import React from "react";
import { Link } from "react-router-dom";
import { useReserver } from "./commun";

export default function PiedDePage() {
    const reserver = useReserver();
    return (
        <footer>
            <div className="wrap foot">
                <div>
                    <Link className="brand" to="/">
                        <img src="/brand.png" alt="Logo Cara’Resto" /> CARA’RESTO
                    </Link>
                    <p>
                        <strong>Votre activité, partout au Maroc.</strong>
                    </p>
                    <p>
                        Louez une caravane de restauration adaptée à votre projet : snack, café, crêperie ou
                        glacier.
                    </p>
                    <button type="button" className="btn gold" onClick={() => reserver()}>
                        Réserver une caravane
                    </button>
                </div>
                <div>
                    <h3>Navigation</h3>
                    <Link to="/">Accueil</Link>
                    <Link to="/catalogue">Catégories</Link>
                    <Link to="/a-propos">À propos</Link>
                    <a
                        href="/reservation"
                        onClick={e => {
                            e.preventDefault();
                            reserver();
                        }}
                    >
                        Réservation
                    </a>
                </div>
                <div>
                    <h3>Besoin d’aide ?</h3>
                    <Link to="/assistance">Assistance</Link>
                    {/* RG2 : « Questions fréquentes » ouvre la partie questions de la page Assistance */}
                    <Link to="/assistance#questions-frequentes">Questions fréquentes</Link>
                    <Link to="/contact">Contact</Link>
                </div>
                <div>
                    <h3>Informations légales</h3>
                    <Link to="/confidentialite">Politique de confidentialité</Link>
                </div>
            </div>
            {/* RG4 : l'année en cours s'affiche automatiquement */}
            <div className="wrap copyright">
                © {new Date().getFullYear()} Cara’Resto. Tous droits réservés.
            </div>
        </footer>
    );
}

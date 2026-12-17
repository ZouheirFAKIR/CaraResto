// Header commun à toutes les pages (cahier des charges de Zouheir)
// Visiteur : lien « Se connecter ». Client connecté : son prénom, avec le menu
// Mes réservations, Mon profil, Se déconnecter. Sur téléphone : bouton menu.
import React, { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useConnexion, useReserver } from "./commun";
import { Menu, X, ChevronDown } from "lucide-react";

export default function EnTete() {
    const { utilisateur, seDeconnecter } = useConnexion();
    const reserver = useReserver();
    const [menuTelephoneOuvert, setMenuTelephoneOuvert] = useState(false);
    const [menuCompteOuvert, setMenuCompteOuvert] = useState(false);
    const location = useLocation();

    // Les menus se referment quand on change de page
    useEffect(() => {
        setMenuTelephoneOuvert(false);
        setMenuCompteOuvert(false);
    }, [location.pathname]);

    return (
        <header>
            <div className="nav">
                <Link className="brand" to="/" aria-label="Cara’Resto, accueil">
                    <img src="/brand.png" alt="Logo Cara’Resto" /> CARA’RESTO
                </Link>
                <button
                    type="button"
                    className="menu-toggle"
                    aria-expanded={menuTelephoneOuvert}
                    aria-controls="menu-principal"
                    onClick={() => setMenuTelephoneOuvert(o => !o)}
                >
                    {menuTelephoneOuvert ? <X size={20} /> : <Menu size={20} />}
                    <span className="sr-only">Menu</span>
                </button>
                <div id="menu-principal" className={"nav-links" + (menuTelephoneOuvert ? " open" : "")}>
                    {/* NavLink souligne automatiquement le lien de la page en cours */}
                    <nav aria-label="Menu principal">
                        <NavLink to="/" end>
                            Accueil
                        </NavLink>
                        <NavLink to="/catalogue">Catégories</NavLink>
                        <NavLink to="/a-propos">À propos</NavLink>
                        <NavLink to="/assistance">Assistance</NavLink>
                        <NavLink to="/contact">Contact</NavLink>
                    </nav>
                    <div className="nav-actions">
                        <button type="button" className="btn" onClick={() => reserver()}>
                            Réservation
                        </button>
                        {utilisateur ? (
                            <div className="user-menu">
                                <button
                                    type="button"
                                    className="outline"
                                    aria-haspopup="menu"
                                    aria-expanded={menuCompteOuvert}
                                    onClick={() => setMenuCompteOuvert(m => !m)}
                                >
                                    {utilisateur.prenom} <ChevronDown size={15} />
                                </button>
                                {menuCompteOuvert && (
                                    <div className="user-dropdown" role="menu">
                                        {utilisateur.role === "client" && (
                                            <Link role="menuitem" to="/mes-reservations">
                                                Mes réservations
                                            </Link>
                                        )}
                                        {utilisateur.role === "administrateur" && (
                                            <Link role="menuitem" to="/administration">
                                                Administration
                                            </Link>
                                        )}
                                        <Link role="menuitem" to="/mon-profil">
                                            Mon profil
                                        </Link>
                                        <button
                                            role="menuitem"
                                            type="button"
                                            className="link-btn"
                                            onClick={seDeconnecter}
                                        >
                                            Se déconnecter
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <Link className="login-link" to="/connexion">
                                Se connecter
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
}

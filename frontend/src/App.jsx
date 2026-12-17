// Liste des pages de l'application : une adresse = une page du cahier des charges.
import React, { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { api } from "./api";
import { ContexteConnexion, useConnexion, Message } from "./composants/commun";
import EnTete from "./composants/EnTete";
import PiedDePage from "./composants/PiedDePage";

// Ornella
import Accueil from "./pages/Accueil";
import Contact from "./pages/Contact";
// Zouheir
import APropos from "./pages/APropos";
import MonProfil from "./pages/MonProfil";
// Khadija
import Catalogue from "./pages/Catalogue";
import MesReservations from "./pages/MesReservations";
// Fati
import ReservationPaiement from "./pages/ReservationPaiement";
// Zakaria
import SupportAssistance from "./pages/SupportAssistance";
import Administration from "./pages/Administration";
// Charlotte
import Confidentialite from "./pages/Confidentialite";
// Aboubakar
import Connexion from "./pages/Connexion";
import CreerCompte from "./pages/CreerCompte";
import { MotDePasseOublie, NouveauMotDePasse } from "./pages/MotDePasseOublie";

// Page réservée aux personnes connectées (et, si "roles" est donné, à certains rôles) :
// - non connecté : page Connexion, puis retour à la page demandée ;
// - sans les droits : accueil avec « Accès refusé : droits d’administration requis ».
function PageProtegee({ roles, children }) {
    const { utilisateur, afficherMessage } = useConnexion();
    const location = useLocation();
    const refuse = utilisateur && roles && !roles.includes(utilisateur.role);
    useEffect(() => {
        if (!utilisateur)
            afficherMessage({ erreur: "Veuillez vous connecter ou créer un compte pour continuer" });
        else if (refuse)
            afficherMessage({
                erreur: roles.includes("administrateur")
                    ? "Accès refusé : droits d’administration requis"
                    : "Accès refusé"
            });
    }, [utilisateur, refuse]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!utilisateur)
        return (
            <Navigate
                to={"/connexion?retour=" + encodeURIComponent(location.pathname + location.search)}
                replace
            />
        );
    if (refuse) return <Navigate to="/" replace />;
    return children;
}

// L'utilisateur connecté est gardé dans le navigateur :
// localStorage si « Rester connecté », sinon sessionStorage (effacé à la fermeture)
function lireUtilisateurEnregistre() {
    try {
        return JSON.parse(
            localStorage.getItem("utilisateur") || sessionStorage.getItem("utilisateur") || "null"
        );
    } catch {
        return null;
    }
}

export default function App() {
    const [utilisateur, setUtilisateur] = useState(lireUtilisateurEnregistre);
    const [message, setMessage] = useState(null);
    const naviguer = useNavigate();
    const location = useLocation();

    // Un message affiché après une redirection reste sur la page d'arrivée,
    // puis s'efface au changement de page suivant
    const pagePrecedente = useRef(null);
    useEffect(() => {
        if (pagePrecedente.current !== null && pagePrecedente.current !== location.pathname) {
            setMessage(m => (!m ? m : m.vu ? null : { ...m, vu: true }));
        }
        pagePrecedente.current = location.pathname;
    }, [location.pathname]);

    // À chaque clic sur un lien : on remonte en haut de la page,
    // sauf si l'adresse vise une partie de la page (exemple : /assistance#questions-frequentes),
    // auquel cas on descend jusqu'à cette partie.
    useEffect(() => {
        if (!location.hash) {
            window.scrollTo(0, 0);
            return;
        }
        const minuteur = setTimeout(() => {
            document
                .getElementById(location.hash.slice(1))
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 50);
        return () => clearTimeout(minuteur);
    }, [location.key]); // eslint-disable-line react-hooks/exhaustive-deps
    const afficherMessage = m => setMessage(m ? { ...m, vu: false } : null);

    function oublierUtilisateur() {
        for (const stockage of [localStorage, sessionStorage]) {
            stockage.removeItem("jeton");
            stockage.removeItem("utilisateur");
        }
        setUtilisateur(null);
    }

    // Au chargement : si la session a expiré côté serveur (30 minutes sans action), on oublie l'utilisateur
    useEffect(() => {
        if (utilisateur)
            api("/auth/moi")
                .then(u => setUtilisateur(x => ({ ...x, ...u })))
                .catch(e => {
                    if (e.status === 401 || e.status === 403) oublierUtilisateur();
                });
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Se déconnecter (Ornella) : retour à l'accueil avec « Vous êtes bien déconnecté(e) »
    async function seDeconnecter() {
        try {
            await api("/auth/deconnexion", "POST");
        } catch {
            /* session déjà fermée côté serveur */
        }
        oublierUtilisateur();
        naviguer("/");
        afficherMessage({ message: "Vous êtes bien déconnecté(e)" });
    }

    return (
        <ContexteConnexion.Provider value={{ utilisateur, setUtilisateur, seDeconnecter, afficherMessage }}>
            <EnTete />
            {message && (
                <div className="wrap flash">
                    <Message erreur={message.erreur} message={message.message} />
                </div>
            )}
            <Routes>
                <Route path="/" element={<Accueil />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/a-propos" element={<APropos />} />
                <Route path="/catalogue" element={<Catalogue />} />
                <Route path="/assistance" element={<SupportAssistance />} />
                <Route path="/confidentialite" element={<Confidentialite />} />
                <Route path="/connexion" element={<Connexion />} />
                <Route path="/inscription" element={<CreerCompte />} />
                <Route path="/mot-de-passe-oublie" element={<MotDePasseOublie />} />
                <Route path="/reinitialisation" element={<NouveauMotDePasse />} />
                <Route
                    path="/reservation"
                    element={
                        <PageProtegee roles={["client"]}>
                            <ReservationPaiement />
                        </PageProtegee>
                    }
                />
                <Route
                    path="/reservation/:idCaravane"
                    element={
                        <PageProtegee roles={["client"]}>
                            <ReservationPaiement />
                        </PageProtegee>
                    }
                />
                <Route
                    path="/mes-reservations"
                    element={
                        <PageProtegee roles={["client"]}>
                            <MesReservations />
                        </PageProtegee>
                    }
                />
                <Route
                    path="/mon-profil"
                    element={
                        <PageProtegee>
                            <MonProfil />
                        </PageProtegee>
                    }
                />
                <Route
                    path="/administration"
                    element={
                        <PageProtegee roles={["administrateur"]}>
                            <Administration />
                        </PageProtegee>
                    }
                />
                {/* Adresse inconnue : retour à l'accueil */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <PiedDePage />
        </ContexteConnexion.Provider>
    );
}

// Outils communs à toutes les pages : connexion, chargement des données,
// formulaires, messages et règles de saisie (cahier des charges, partie « Messages »).
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { CONTACT } from "../config";
import { Phone, MessageCircle, Mail } from "lucide-react";

// ---------- Utilisateur connecté, partagé par toutes les pages ----------
export const ContexteConnexion = createContext(null);
export const useConnexion = () => useContext(ContexteConnexion);

// ---------- Affichage des montants et des dates ----------
export const dirhams = n =>
    `${Number(n || 0).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} dirhams`;

// Date du jour au Maroc, format AAAA-MM-JJ
export function aujourdhui() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Casablanca",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());
}

// "2026-12-20" -> "20/12/2026"
export const dateFr = d => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");

// ---------- Charger des données depuis l'API ----------
// const { donnees, erreur, chargement, recharger } = useDonnees("/zones");
export function useDonnees(chemin) {
    const [donnees, setDonnees] = useState(null);
    const [erreur, setErreur] = useState("");
    const [chargement, setChargement] = useState(true);
    const recharger = useCallback(() => {
        if (!chemin) {
            setChargement(false);
            return;
        }
        setErreur("");
        setChargement(true);
        api(chemin)
            .then(setDonnees)
            .catch(e => setErreur(e.message))
            .finally(() => setChargement(false));
    }, [chemin]);
    useEffect(recharger, [recharger]);
    return { donnees, erreur, chargement, recharger };
}

// ---------- Messages (vert = réussi, rouge = erreur) ----------
export function Message({ erreur, message }) {
    return (
        <>
            {erreur && (
                <p className="error" role="alert">
                    {erreur}
                </p>
            )}
            {message && (
                <p className="success" role="status">
                    {message}
                </p>
            )}
        </>
    );
}

// ---------- Formulaires ----------
// Un champ en erreur a une bordure rouge et son message juste en dessous ;
// un champ valide n'affiche aucun message.
export function useFormulaire(valeursDeDepart = {}) {
    const [valeurs, setValeurs] = useState(valeursDeDepart);
    const [erreurs, setErreurs] = useState({});
    const [erreurGenerale, setErreurGenerale] = useState("");
    const [envoiEnCours, setEnvoiEnCours] = useState(false);

    const changer = (nom, valeur) => {
        setValeurs(v => ({ ...v, [nom]: valeur }));
        setErreurs(e => (e[nom] ? { ...e, [nom]: "" } : e));
    };

    // Remonte jusqu'au premier champ en erreur
    const allerAuPremierChampEnErreur = () =>
        setTimeout(() => {
            const champ = document.querySelector('[aria-invalid="true"]');
            if (champ) {
                champ.scrollIntoView({ behavior: "smooth", block: "center" });
                champ.focus({ preventScroll: true });
            }
        }, 0);

    // verifier(valeurs) renvoie { champ: "message d'erreur" } ; envoyer(valeurs) appelle l'API
    const soumettre = (verifier, envoyer) => async e => {
        e?.preventDefault?.();
        setErreurGenerale("");
        const trouvees = Object.fromEntries(
            Object.entries(verifier ? verifier(valeurs) : {}).filter(([, message]) => message)
        );
        setErreurs(trouvees);
        if (Object.keys(trouvees).length) {
            allerAuPremierChampEnErreur();
            return;
        }
        setEnvoiEnCours(true);
        try {
            await envoyer(valeurs);
        } catch (err) {
            // Le serveur indique le champ concerné : le message s'affiche sous ce champ
            if (err.champ) {
                setErreurs({ [err.champ]: err.message });
                allerAuPremierChampEnErreur();
            } else setErreurGenerale(err.message);
        } finally {
            setEnvoiEnCours(false);
        }
    };

    return {
        valeurs,
        setValeurs,
        changer,
        erreurs,
        setErreurs,
        erreurGenerale,
        setErreurGenerale,
        envoiEnCours,
        soumettre
    };
}

// Un champ de formulaire : texte, liste déroulante, zone de texte ou mot de passe
export function Champ({
    formulaire,
    nom,
    libelle,
    type = "text",
    choix,
    obligatoire,
    aide,
    placeholder,
    maxLength,
    min,
    max,
    autoComplete,
    children,
    disabled
}) {
    const [voirMotDePasse, setVoirMotDePasse] = useState(false);
    const erreur = formulaire.erreurs[nom];
    const valeur = formulaire.valeurs[nom] ?? "";
    const commun = {
        id: "champ-" + nom,
        name: nom,
        value: valeur,
        disabled,
        "aria-invalid": erreur ? "true" : "false",
        "aria-describedby": erreur ? "erreur-" + nom : undefined,
        onChange: e => formulaire.changer(nom, e.target.value)
    };
    let saisie;
    if (choix) {
        saisie = (
            <select {...commun}>
                {choix.map(c => (
                    <option key={c.value} value={c.value} disabled={c.disabled}>
                        {c.label}
                    </option>
                ))}
            </select>
        );
    } else if (type === "textarea") {
        saisie = <textarea {...commun} rows={5} maxLength={maxLength} placeholder={placeholder} />;
    } else if (type === "password") {
        // Bouton « Afficher » sur chaque champ de mot de passe
        saisie = (
            <div className="password-field">
                <input {...commun} type={voirMotDePasse ? "text" : "password"} autoComplete={autoComplete} />
                <button
                    type="button"
                    className="show-btn"
                    onClick={() => setVoirMotDePasse(v => !v)}
                    aria-label={voirMotDePasse ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                >
                    {voirMotDePasse ? "Masquer" : "Afficher"}
                </button>
            </div>
        );
    } else {
        saisie = (
            <input
                {...commun}
                type={type}
                maxLength={maxLength}
                placeholder={placeholder}
                min={min}
                max={max}
                autoComplete={autoComplete}
            />
        );
    }
    return (
        <div className={"field" + (erreur ? " has-error" : "")}>
            <label htmlFor={"champ-" + nom}>
                {libelle}
                {obligatoire && (
                    <span className="req" aria-hidden="true">
                        {" "}
                        *
                    </span>
                )}
            </label>
            {saisie}
            {aide && !erreur && <small className="hint">{aide}</small>}
            {children}
            {erreur && (
                <p className="field-error" id={"erreur-" + nom}>
                    {erreur}
                </p>
            )}
        </div>
    );
}

// Une case à cocher (acceptation des conditions, « Rester connecté »…)
export function CaseACocher({ formulaire, nom, libelle }) {
    const erreur = formulaire.erreurs[nom];
    return (
        <div className={"field" + (erreur ? " has-error" : "")}>
            <label className="check">
                <input
                    type="checkbox"
                    name={nom}
                    checked={!!formulaire.valeurs[nom]}
                    aria-invalid={erreur ? "true" : "false"}
                    onChange={e => formulaire.changer(nom, e.target.checked)}
                />{" "}
                {libelle}
            </label>
            {erreur && <p className="field-error">{erreur}</p>}
        </div>
    );
}

// ---------- Règles de saisie communes ----------
export const emailValide = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim());
export const telephoneValide = v => /^[0-9]{10}$/.test(String(v || ""));
export const nomValide = v => /^[A-Za-zÀ-ÖØ-öø-ÿ' -]{2,50}$/.test(String(v || "").trim());
// Mot de passe : renvoie la condition qui manque, ou null si tout est bon
export function conditionMotDePasse(m) {
    if (!m || m.length < 8) return "Le mot de passe doit contenir au moins 8 caractères";
    if (!/[A-Z]/.test(m)) return "Le mot de passe doit contenir une majuscule";
    if (!/[a-z]/.test(m)) return "Le mot de passe doit contenir une minuscule";
    if (!/[0-9]/.test(m)) return "Le mot de passe doit contenir un chiffre";
    if (!/[^A-Za-z0-9]/.test(m)) return "Le mot de passe doit contenir un caractère spécial";
    return null;
}

// ---------- Bouton « Réserver » ----------
// Connecté : page Réservation. Sinon : message, page Connexion, puis retour à la caravane choisie.
export function useReserver() {
    const { utilisateur, afficherMessage } = useConnexion();
    const naviguer = useNavigate();
    return (chemin = "/reservation") => {
        if (utilisateur && utilisateur.role === "client") naviguer(chemin);
        else if (utilisateur) afficherMessage({ erreur: "La réservation est réservée aux comptes clients." });
        else {
            afficherMessage({
                erreur: "Veuillez vous connecter ou créer un compte pour réserver cette caravane"
            });
            naviguer("/connexion?retour=" + encodeURIComponent(chemin));
        }
    };
}

// ---------- Coordonnées de contact (Accueil, Contact, Support) ----------
// Les numéros et l'adresse sont « à confirmer » : ils se règlent dans config.js
export function CoordonneesContact({ urgence = false }) {
    const tel = n =>
        n ? <a href={"tel:" + n}>{n.replace(/(\d{2})(?=\d)/g, "$1 ")}</a> : <em>numéro à confirmer</em>;
    return (
        <ul className="contact-list">
            <li>
                <Phone size={17} />{" "}
                <span>
                    Téléphone ({CONTACT.horaires}) : {tel(CONTACT.telephone)}
                </span>
            </li>
            <li>
                <MessageCircle size={17} />{" "}
                <span>
                    WhatsApp (réponse rapide) :{" "}
                    {CONTACT.whatsapp ? (
                        <a
                            href={"https://wa.me/212" + CONTACT.whatsapp.slice(1)}
                            target="_blank"
                            rel="noreferrer"
                        >
                            {CONTACT.whatsapp}
                        </a>
                    ) : (
                        <em>numéro à confirmer</em>
                    )}
                </span>
            </li>
            <li>
                <Mail size={17} />{" "}
                <span>
                    E-mail (réponse sous 24 heures) :{" "}
                    {CONTACT.email ? (
                        <a href={"mailto:" + CONTACT.email}>{CONTACT.email}</a>
                    ) : (
                        <em>adresse à confirmer</em>
                    )}
                </span>
            </li>
            {urgence && (
                <li className="urgent">
                    <Phone size={17} /> <span>Urgence panne, 24 h/24 et 7 j/7 : {tel(CONTACT.urgence)}</span>
                </li>
            )}
        </ul>
    );
}

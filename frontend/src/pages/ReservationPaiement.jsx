// Page Réservation et paiement.
// Cette page contient 4 étapes : dates et lieu, options,
// informations du client et paiement.
import React, { useEffect, useRef, useState } from "react";

// useParams récupère l'identifiant de la caravane depuis l'URL.
// Link permet de naviguer vers une autre page.
import { useParams, Link } from "react-router-dom";

// api permet de communiquer avec le backend.
import { api } from "../api";

// Importation des fonctions et composants communs.
import {
    useConnexion,
    useDonnees,
    useFormulaire,
    Champ,
    CaseACocher,
    Message,
    dirhams,
    aujourdhui,
    dateFr,
    emailValide,
    telephoneValide,
    nomValide
} from "../composants/commun";

// ACTIVITES contient les types d'activités proposés.
import { ACTIVITES } from "../config";

// CheckCircle affiche une icône de confirmation.
import { CheckCircle } from "lucide-react";

export default function ReservationPaiement() {

    // useParams récupère l'identifiant de la caravane dans l'URL.
    // Exemple : /reservation/2 signifie que la caravane numéro 2 est choisie.
    const { idCaravane: id } = useParams();

    // Récupération des informations du client connecté.
    const { utilisateur } = useConnexion();

    // Récupération de la liste des caravanes si aucune n'est déjà choisie.
    const caravanes = useDonnees(id ? null : "/caravanes");

    // Récupération des zones et des options depuis le backend.
    const zones = useDonnees("/zones");
    const options = useDonnees("/options");

    // Récupération des informations de la caravane sélectionnée.
    const caravane = useDonnees(id ? "/caravanes/" + id : null);

    // Initialisation du formulaire avec les valeurs par défaut.
    // Les informations du client sont récupérées depuis son compte.
    const formulaire = useFormulaire({
        idCaravane: id || "",
        dateDebut: "",
        dateFin: "",
        typeActivite: "",
        idZone: "",
        options: [],
        prenom: utilisateur.prenom || "",
        nom: utilisateur.nom || "",
        email: utilisateur.email || "",
        telephone: utilisateur.telephone || "",
        nomActivite: "",
        remarques: "",
        nbEcheances: "1",
        codePromo: "",
        conditionsAcceptees: false
    });

    // valeurs contient toutes les informations saisies dans le formulaire.
    const v = formulaire.valeurs;

    // useState permet de mémoriser des informations qui peuvent changer.
    const [dispo, setDispo] = useState(null); // Disponibilité de la caravane.
    const [recap, setRecap] = useState(null); // Récapitulatif du prix.
    const [promo, setPromo] = useState({
        code: "",
        message: "",
        erreur: ""
    }); // Résultat de la vérification du code promo.

    // Conserve l'identifiant de la réservation si le paiement échoue.
    const [idReservation, setIdReservation] = useState(null);

    // Contient les informations après un paiement réussi.
    const [confirmation, setConfirmation] = useState(null);

    // useEffect exécute automatiquement ce code lorsque les données changent.
    // Ici, on remplit automatiquement l'activité et la zone de la caravane.
    useEffect(() => {
        if (
            caravane.donnees &&
            !v.typeActivite &&
            ACTIVITES.includes(caravane.donnees.categorie)
        )
            formulaire.changer("typeActivite", caravane.donnees.categorie);

        if (caravane.donnees && !v.idZone)
            formulaire.changer("idZone", String(caravane.donnees.idZone));

    }, [caravane.donnees]);

    // Vérifie que les dates sont remplies, valides et ne sont pas dans le passé.
    const datesOk =
        v.dateDebut &&
        v.dateFin &&
        v.dateDebut >= aujourdhui() &&
        v.dateFin >= v.dateDebut;

    // Vérification automatique de la disponibilité de la caravane.
    useEffect(() => {

        // On réinitialise le résultat de la disponibilité.
        setDispo(null);

        // Si les informations nécessaires sont absentes, on arrête.
        if (!v.idCaravane || !v.dateDebut || !v.dateFin) return;

        // Si les dates sont incorrectes, on affiche un message d'erreur.
        if (!datesOk) {
            setDispo({
                disponible: false,
                message: "Choisissez des dates valides."
            });
            return;
        }

        // URLSearchParams prépare les paramètres à envoyer au backend.
        const q = new URLSearchParams({
            idCaravane: v.idCaravane,
            dateDebut: v.dateDebut,
            dateFin: v.dateFin
        });

        // Appel API pour vérifier si la caravane est disponible.
        api("/reservations/disponibilite?" + q)
            .then(setDispo)//pour recuperer result
            .catch(e =>//aficher msg d'erreur
                setDispo({
                    disponible: false,
                    message: e.message
                })
            );

    }, [v.idCaravane, v.dateDebut, v.dateFin]);

    // useRef conserve un numéro sans provoquer un nouveau rendu.
    // Il permet d'ignorer les anciens résultats de calcul du prix.
    const appel = useRef(0);

    // Calcul automatique du devis lorsque le client change ses choix.
    useEffect(() => {

        // On ne calcule pas le prix si les dates ou la disponibilité sont incorrectes.
        if (!v.idCaravane || !datesOk || !dispo?.disponible) {
            setRecap(null);
            return;
        }

        // Numéro de la demande actuelle pour éviter les réponses anciennes.
        const n = ++appel.current;

        // Envoi des informations au backend pour calculer le devis.
        api("/reservations/devis", "POST", {
            idCaravane: Number(v.idCaravane),
            dateDebut: v.dateDebut,
            dateFin: v.dateFin,
            options: v.options,
            codePromo: promo.code || undefined
        })
            .then(r => {
                // On affiche uniquement le résultat de la dernière demande.
                if (n === appel.current) setRecap(r);
            })
            .catch(e => {
                if (n === appel.current) {
                    setRecap(null);

                    // Si le code promo est incorrect, on affiche son erreur.
                    if (e.champ === "codePromo")
                        setPromo({
                            code: "",
                            message: "",
                            erreur: e.message
                        });
                }
            });

    }, [
        v.idCaravane,
        v.dateDebut,
        v.dateFin,
        v.options.join(","),
        promo.code,
        dispo?.disponible
    ]);

    // Si la location commence dans moins de 7 jours,
    // le paiement en plusieurs fois n'est pas autorisé.
    useEffect(() => {
        if (
            recap &&
            !recap.plusieursFois &&
            v.nbEcheances !== "1"
        )
            formulaire.changer("nbEcheances", "1");

    }, [recap]);

    // Fonction qui vérifie le code promotionnel.
    const appliquer = async () => {

        // trim() supprime les espaces au début et à la fin du code.
        const code = v.codePromo.trim();

        // Le code doit contenir entre 3 et 20 caractères.
        if (code.length < 3 || code.length > 20) {
            setPromo({
                code: "",
                message: "",
                erreur: "Ce code n’est pas valide."
            });
            return;
        }

        try {
            // Vérification du code promo auprès du backend.
            const r = await api(
                "/codes-promo/verifier/" + encodeURIComponent(code)
            );

            // Affichage du message retourné par le backend.
            setPromo({
                code,
                message: r.message,
                erreur: ""
            });

        } catch (e) {  // gérer les erreurs
            // Affichage de l'erreur si le code est refusé.
            setPromo({
                code: "",
                message: "",
                erreur: e.message
            });
        }
    };

    // Cette fonction permet de sélectionner ou désélectionner une option.
    const toggleOption = idOption =>
        formulaire.changer(
            "options",

            // Si l'option existe déjà, on la retire.
            // Sinon, on l'ajoute à la liste des options choisies.
            v.options.includes(idOption)
                ? v.options.filter(o => o !== idOption)
                : [...v.options, idOption]
        );

    // Fonction qui vérifie les informations saisies par le client.
    const valider = x => ({

        // Vérifie que le client a choisi une caravane.
        idCaravane: !x.idCaravane
            ? "Choisissez une caravane."
            : "",

        // Vérifie les dates et la disponibilité.
        dateDebut: !datesOk
            ? "Choisissez des dates valides."
            : dispo && !dispo.disponible
              ? dispo.message
              : "",

        // Vérifie le type d'activité.
        typeActivite: !x.typeActivite
            ? "Choisissez un type d’activité et une zone."
            : "",

        // Vérifie la zone choisie.
        idZone: !x.idZone
            ? "Choisissez un type d’activité et une zone."
            : "",

        // Vérifie le prénom : obligatoire, valide et sans chiffres.
        prenom:
            !nomValide(x.prenom) || /[0-9]/.test(x.prenom)
                ? "Indiquez votre prénom et votre nom."
                : "",

        // Vérifie le nom.
        nom:
            !nomValide(x.nom) || /[0-9]/.test(x.nom)
                ? "Indiquez votre prénom et votre nom."
                : "",

        // Vérifie le format de l'adresse e-mail.
        email: !emailValide(x.email)
            ? "L’adresse e-mail doit contenir @ et une adresse valide."
            : "",

        // Vérifie le numéro de téléphone.
        telephone: !telephoneValide(x.telephone)
            ? "Vérifiez votre numéro de téléphone (10 chiffres)."
            : "",

        // Vérifie que le client accepte les conditions de location.
        conditionsAcceptees: !x.conditionsAcceptees
            ? "Vous devez accepter les conditions de location."
            : ""
    });

    // Fonction principale appelée lorsque le client clique sur
    // le bouton « Confirmer et payer ».
    const payer = formulaire.soumettre(valider, async x => {

        // On récupère l'identifiant de réservation s'il existe déjà.
        let idRes = idReservation;

        // Si aucune réservation n'existe, on la crée.
        if (!idRes) {

            // Envoi des informations de réservation au backend.
            const r = await api("/reservations", "POST", {

                // Number() transforme les identifiants en nombres.
                idCaravane: Number(x.idCaravane),

                dateDebut: x.dateDebut,
                dateFin: x.dateFin,
                typeActivite: x.typeActivite,
                idZone: Number(x.idZone),
                options: x.options,

                // Informations personnelles du client.
                prenom: x.prenom,
                nom: x.nom,
                email: x.email,
                telephone: x.telephone,

                // Ces informations sont facultatives.
                nomActivite: x.nomActivite || undefined,
                remarques: x.remarques || undefined,
                codePromo: promo.code || undefined,

                // Confirmation de l'acceptation des conditions.
                conditionsAcceptees: x.conditionsAcceptees
            });

            // Récupération et conservation de l'identifiant créé.
            idRes = r.idReservation;
            setIdReservation(idRes);
        }

        // Envoi de la demande de paiement au backend.
        const p = await api("/paiements", "POST", {
            idReservation: idRes,
            nbEcheances: Number(x.nbEcheances),
            conditionsAcceptees: x.conditionsAcceptees
        });

        // Enregistrement du résultat du paiement dans l'état confirmation.
        setConfirmation(p);

        // Retour automatique en haut de la page.
        window.scrollTo({ top: 0 });
    });

    // Si le paiement est réussi, on affiche la page de confirmation.
    // Cette partie remplace le formulaire.
    if (confirmation)
        return (
            <main className="wrap section narrow center">

                {/* Icône qui indique que la réservation est confirmée. */}
                <CheckCircle size={48} className="ok-icon" />

                <h1>Réservation enregistrée</h1>

                {/* Affichage du numéro de réservation. */}
                <p>
                    Numéro de réservation :
                    <strong>{confirmation.idReservation}</strong>
                </p>

                {/* Affichage des dates de location. */}
                <p>
                    Du {dateFr(confirmation.dateDebut)} au{" "}
                    {dateFr(confirmation.dateFin)}
                </p>

                {/* Affichage du montant payé et du total. */}
                <p>
                    Montant payé :
                    <strong>{dirhams(confirmation.montantPaye)}</strong>
                    (total {dirhams(confirmation.total)})
                </p>

                {/* Affichage de l'échéancier si le paiement est en plusieurs fois. */}
                {confirmation.echeancier.length > 1 && (
                    <ul className="plain">
                        {confirmation.echeancier.map(e => (
                            <li key={e.numero}>
                                Échéance {e.numero} :
                                {dirhams(e.montant)} le {dateFr(e.date)}
                            </li>
                        ))}
                    </ul>
                )}

                <p>
                    Un e-mail de confirmation et le reçu ont été envoyés à votre adresse.
                </p>

                {/* Link permet d'aller vers la page Mes réservations. */}
                <Link className="btn" to="/mes-reservations">
                    Mes réservations
                </Link>
            </main>
        );

    // Récupération des échéances correspondant au choix du client.
    const echeances = recap?.echeanciers?.[v.nbEcheances] || [];

    // Récupération du montant de la première échéance.
    const aPayer = echeances[0]?.montant;

    // Récupération du nom de la caravane sélectionnée.
    const nomCaravane =
        caravane.donnees?.nom ||
        (caravanes.donnees || []).find(
            c => String(c.idCaravane) === String(v.idCaravane)
        )?.nom;

    // Affichage du formulaire de réservation et du récapitulatif.
    return (
        <main className="wrap section">

            <h1>Réservation et paiement</h1>

            <div className="resa-layout">

                {/* Formulaire principal : les 4 étapes de réservation. */}
                <form onSubmit={payer} noValidate>

                    {/* ÉTAPE 1 : choix de la caravane, des dates et du lieu. */}
                    <fieldset
                        className="panel step"
                        disabled={!!idReservation}
                    >
                        <legend>1. Dates et lieu</legend>

                        {/* Si aucune caravane n'est choisie dans l'URL,
                            on affiche une liste de caravanes. */}
                        {!id && (
                            <Champ
                                formulaire={formulaire}
                                nom="idCaravane"
                                libelle="Caravane"
                                obligatoire
                                choix={[
                                    {
                                        value: "",
                                        label: "Choisir une caravane"
                                    },
                                    ...(caravanes.donnees || []).map(c => ({
                                        value: String(c.idCaravane),
                                        label: `${c.nom} – ${dirhams(c.prixJournalier)} par jour`
                                    }))
                                ]}
                            />
                        )}

                        {/* Si la caravane est déjà choisie, on affiche son nom. */}
                        {id && nomCaravane && (
                            <p>
                                Caravane : <strong>{nomCaravane}</strong>
                            </p>
                        )}

                        {/* Saisie des dates de début et de fin. */}
                        <div className="row2">
                            <Champ
                                formulaire={formulaire}
                                nom="dateDebut"
                                libelle="Date de début"
                                type="date"
                                min={aujourdhui()}
                                obligatoire
                            />

                            <Champ
                                formulaire={formulaire}
                                nom="dateFin"
                                libelle="Date de fin"
                                type="date"
                                min={v.dateDebut || aujourdhui()}
                                obligatoire
                            />
                        </div>

                        {/* Affichage du résultat de disponibilité. */}
                        {dispo && (
                            <p className={dispo.disponible ? "success" : "error"}>
                                {dispo.message}
                            </p>
                        )}

                        {/* Choix du type d'activité et de la zone. */}
                        <div className="row2">
                            <Champ
                                formulaire={formulaire}
                                nom="typeActivite"
                                libelle="Type d’activité"
                                obligatoire
                                choix={[
                                    { value: "", label: "Choisir" },
                                    ...ACTIVITES.map(a => ({
                                        value: a,
                                        label: a
                                    }))
                                ]}
                            />

                            <Champ
                                formulaire={formulaire}
                                nom="idZone"
                                libelle="Zone"
                                obligatoire
                                choix={[
                                    {
                                        value: "",
                                        label: "Choisir une zone"
                                    },
                                    ...(zones.donnees || []).map(z => ({
                                        value: String(z.idZone),
                                        label: z.nom
                                    }))
                                ]}
                            />
                        </div>
                    </fieldset>

                    {/* ÉTAPE 2 : choix des options supplémentaires. */}
                    <fieldset
                        className="panel step"
                        disabled={!!idReservation}
                    >
                        <legend>2. Options</legend>

                        {/* Message affiché lorsqu'aucune option n'existe. */}
                        {(options.donnees || []).length === 0 && (
                            <p className="hint">
                                Aucune option proposée pour le moment.
                            </p>
                        )}

                        {/* map() parcourt la liste des options disponibles. */}
                        {(options.donnees || []).map(o => (
                            <label className="check" key={o.idOption}>
                                <input
                                    type="checkbox"
                                    checked={v.options.includes(o.idOption)}

                                    // Appelle toggleOption pour ajouter ou retirer une option.
                                    onChange={() => toggleOption(o.idOption)}
                                />
                                {o.nom} (+ {dirhams(o.prix)})
                            </label>
                        ))}
                    </fieldset>

                    {/* ÉTAPE 3 : informations personnelles du client. */}
                    <fieldset
                        className="panel step"
                        disabled={!!idReservation}
                    >
                        <legend>3. Vos informations</legend>

                        {/* Saisie du prénom et du nom. */}
                        <div className="row2">
                            <Champ
                                formulaire={formulaire}
                                nom="prenom"
                                libelle="Prénom"
                                obligatoire
                                maxLength={50}
                                autoComplete="given-name"
                            />

                            <Champ
                                formulaire={formulaire}
                                nom="nom"
                                libelle="Nom"
                                obligatoire
                                maxLength={50}
                                autoComplete="family-name"
                            />
                        </div>

                        {/* Saisie de l'e-mail et du téléphone. */}
                        <div className="row2">
                            <Champ
                                formulaire={formulaire}
                                nom="email"
                                libelle="E-mail"
                                type="email"
                                obligatoire
                                autoComplete="email"
                            />

                            <Champ
                                formulaire={formulaire}
                                nom="telephone"
                                libelle="Téléphone"
                                type="tel"
                                obligatoire
                                maxLength={10}
                                autoComplete="tel"
                            />
                        </div>

                        {/* Nom facultatif de l'activité. */}
                        <Champ
                            formulaire={formulaire}
                            nom="nomActivite"
                            libelle="Nom de l’activité"
                            maxLength={100}
                        />

                        {/* Zone de texte pour les remarques du client. */}
                        <Champ
                            formulaire={formulaire}
                            nom="remarques"
                            libelle="Remarques"
                            type="textarea"
                            maxLength={500}
                            aide={`${v.remarques.length} / 500 caractères`}
                        />
                    </fieldset>

                    {/* ÉTAPE 4 : choix du mode de paiement et validation. */}
                    <fieldset className="panel step">
                        <legend>4. Paiement</legend>

                        <div className="field">
                            <span className="label">
                                Modalité de paiement *
                            </span>

                            {/* Le client choisit de payer en 1, 2 ou 3 fois. */}
                            <div className="radios">
                                {["1", "2", "3"].map(n => (
                                    <label className="check" key={n}>
                                        <input
                                            type="radio"
                                            name="nbEcheances"
                                            value={n}
                                            checked={v.nbEcheances === n}

                                            // Désactive les paiements en plusieurs fois
                                            // lorsque la date ne le permet pas.
                                            disabled={
                                                n !== "1" &&
                                                recap &&
                                                !recap.plusieursFois
                                            }

                                            // Met à jour le nombre d'échéances choisi.
                                            onChange={() =>
                                                formulaire.changer("nbEcheances", n)
                                            }
                                        />
                                        En {n} fois
                                    </label>
                                ))}
                            </div>

                            {/* Message si le paiement en plusieurs fois est interdit. */}
                            {recap && !recap.plusieursFois && (
                                <p className="field-error">
                                    Le paiement en plusieurs fois n’est pas disponible pour cette date.
                                </p>
                            )}

                            {/* Affichage d'une éventuelle erreur de validation. */}
                            {formulaire.erreurs.nbEcheances && (
                                <p className="field-error">
                                    {formulaire.erreurs.nbEcheances}
                                </p>
                            )}
                        </div>

                        {/* Zone de saisie et bouton de vérification du code promo. */}
                        <div className="promo-line">
                            <Champ
                                formulaire={formulaire}
                                nom="codePromo"
                                libelle="Code promo"
                                maxLength={20}
                            />

                            {/* Le clic appelle la fonction appliquer(). */}
                            <button
                                type="button"
                                className="outline"
                                onClick={appliquer}
                            >
                                Appliquer
                            </button>
                        </div>

                        {/* Affichage du résultat du code promo. */}
                        {promo.message && (
                            <p className="success">{promo.message}</p>
                        )}

                        {promo.erreur && (
                            <p className="field-error">{promo.erreur}</p>
                        )}

                        {/* Information sur le mode de paiement simulé.
                            Aucune donnée de carte bancaire n'est enregistrée. */}
                        <p className="secure-note">
                            Paiement par carte bancaire dans le formulaire sécurisé du Centre Monétique
                            Interbancaire. <strong>Mode simulation :</strong> le formulaire du Centre
                            Monétique Interbancaire n’est pas encore branché, aucune carte n’est demandée ni
                            débitée. Cara’Resto n’enregistre jamais les données de la carte.
                        </p>

                        {/* Présentation des conditions de location avant acceptation. */}
                        <div className="secure-note">
                            <strong>Conditions de location</strong>
                            <ul>
                                <li>
                                    La caravane est bloquée 30 minutes pendant le paiement ; sans paiement
                                    réussi, la réservation n’est pas confirmée.
                                </li>
                                <li>
                                    Paiement en 1, 2 ou 3 fois ; en 1 fois seulement si la location commence
                                    dans moins de 7 jours.
                                </li>
                                <li>
                                    Modification des dates depuis « Mes réservations », jusqu’à 48 heures
                                    avant le début.
                                </li>
                                <li>
                                    Annulation dans les 24 heures qui suivent la réservation, avec un
                                    remboursement total.
                                </li>
                                <li>
                                    Les impôts sur les emplacements temporaires sont versés par le locataire
                                    aux agents compétents.
                                </li>
                            </ul>
                        </div>

                        {/* Case obligatoire pour accepter les conditions de location. */}
                        <CaseACocher
                            formulaire={formulaire}
                            nom="conditionsAcceptees"
                            libelle={
                                <>
                                    J’accepte les conditions de location ci-dessus et la{" "}
                                    <Link to="/confidentialite" target="_blank">
                                        politique de confidentialité
                                    </Link>
                                </>
                            }
                        />

                        {/* Si une réservation existe déjà, on informe le client
                            qu'il peut réessayer le paiement pendant 30 minutes. */}
                        {idReservation && (
                            <p className="hint">
                                Réservation n° {idReservation} : la caravane reste bloquée 30 minutes.
                                Vos informations sont conservées, vous pouvez réessayer le paiement.
                            </p>
                        )}

                        {/* Message d'erreur général du formulaire. */}
                        <Message erreur={formulaire.erreurGenerale} />

                        {/* Bouton principal : valide le formulaire,
                            crée la réservation puis demande le paiement. */}
                        <button
                            className="btn wide"
                            type="submit"

                            // Désactive le bouton pendant l'envoi ou si la caravane est indisponible.
                            disabled={
                                formulaire.envoiEnCours ||
                                (dispo && !dispo.disponible)
                            }
                        >
                            {formulaire.envoiEnCours
                                ? "Paiement en cours…"
                                : `Confirmer et payer${aPayer ? " " + dirhams(aPayer) : ""}`}
                        </button>
                    </fieldset>
                </form>

                {/* Partie droite : récapitulatif du prix de la réservation. */}
                <aside className="panel recap" aria-live="polite">
                    <h2>Récapitulatif</h2>

                    {/* Tant que le devis n'est pas calculé, on affiche un message. */}
                    {!recap ? (
                        <p className="hint">
                            Choisissez une caravane et des dates disponibles pour voir le prix.
                        </p>
                    ) : (
                        <>
                            {/* Nom de la caravane sélectionnée. */}
                            {nomCaravane && (
                                <p>
                                    <strong>{nomCaravane}</strong>
                                </p>
                            )}

                            {/* Affichage des détails du prix. */}
                            <dl>
                                <dt>Nombre de jours</dt>
                                <dd>{recap.nbJours}</dd>

                                <dt>Prix par jour</dt>
                                <dd>{dirhams(recap.prixJournalier)}</dd>

                                <dt>Prix de la location</dt>
                                <dd>{dirhams(recap.prixLocation)}</dd>

                                {/* Affichage des options sélectionnées. */}
                                {recap.options.map(o => (
                                    <React.Fragment key={o.idOption}>
                                        <dt>{o.nom}</dt>
                                        <dd>{dirhams(o.prix)}</dd>
                                    </React.Fragment>
                                ))}

                                {/* Affichage de la remise si elle existe. */}
                                {recap.remise > 0 && (
                                    <>
                                        <dt>Remise</dt>
                                        <dd>− {dirhams(recap.remise)}</dd>
                                    </>
                                )}

                                {/* Affichage du montant total à payer. */}
                                <dt className="total">Total</dt>
                                <dd className="total">
                                    {dirhams(recap.total)}
                                </dd>
                            </dl>

                            {/* Affichage du calendrier des paiements si plusieurs échéances. */}
                            {echeances.length > 1 && (
                                <>
                                    <h3>Échéancier</h3>
                                    <ul className="plain">
                                        {echeances.map(e => (
                                            <li key={e.numero}>
                                                {dateFr(e.date)} : {dirhams(e.montant)}
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            )}
                        </>
                    )}
                </aside>
            </div>
        </main>
    );
 }
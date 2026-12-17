// Page Réservation et paiement (cahier des charges de Fati)
// 4 étapes : 1. Dates et lieu, 2. Options, 3. Vos informations, 4. Paiement ; récapitulatif à droite.
import React, { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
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
import { ACTIVITES } from "../config";
import { CheckCircle } from "lucide-react";

export default function ReservationPaiement() {
    // Adresse /reservation/2 : la caravane n° 2 est déjà choisie (bouton « Réserver » du catalogue)
    const { idCaravane: id } = useParams();
    const { utilisateur } = useConnexion();
    const caravanes = useDonnees(id ? null : "/caravanes");
    const zones = useDonnees("/zones");
    const options = useDonnees("/options");
    const caravane = useDonnees(id ? "/caravanes/" + id : null);

    // RG4 : informations remplies a partir du compte du client, modifiables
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
    const v = formulaire.valeurs;
    const [dispo, setDispo] = useState(null); // RG1.1 / RG1.3
    const [recap, setRecap] = useState(null); // RG11 : calcule par le systeme
    const [promo, setPromo] = useState({ code: "", message: "", erreur: "" }); // RG5
    const [idReservation, setIdReservation] = useState(null); // conserve en cas de refus du paiement (RG7.3)
    const [confirmation, setConfirmation] = useState(null); // RG10.1

    // Type d'activite par defaut : categorie de la caravane choisie
    useEffect(() => {
        if (caravane.donnees && !v.typeActivite && ACTIVITES.includes(caravane.donnees.categorie))
            formulaire.changer("typeActivite", caravane.donnees.categorie);
        if (caravane.donnees && !v.idZone) formulaire.changer("idZone", String(caravane.donnees.idZone));
    }, [caravane.donnees]); // eslint-disable-line react-hooks/exhaustive-deps

    const datesOk = v.dateDebut && v.dateFin && v.dateDebut >= aujourdhui() && v.dateFin >= v.dateDebut;

    // RG1 : message de disponibilite selon les dates
    useEffect(() => {
        setDispo(null);
        if (!v.idCaravane || !v.dateDebut || !v.dateFin) return;
        if (!datesOk) {
            setDispo({ disponible: false, message: "Choisissez des dates valides." });
            return;
        }
        const q = new URLSearchParams({
            idCaravane: v.idCaravane,
            dateDebut: v.dateDebut,
            dateFin: v.dateFin
        });
        api("/reservations/disponibilite?" + q)
            .then(setDispo)
            .catch(e => setDispo({ disponible: false, message: e.message }));
    }, [v.idCaravane, v.dateDebut, v.dateFin]); // eslint-disable-line react-hooks/exhaustive-deps

    // Recapitulatif mis a jour a chaque choix (p.25 ; RG3.1, RG3.2, RG6.1)
    const appel = useRef(0);
    useEffect(() => {
        if (!v.idCaravane || !datesOk || !dispo?.disponible) {
            setRecap(null);
            return;
        }
        const n = ++appel.current;
        api("/reservations/devis", "POST", {
            idCaravane: Number(v.idCaravane),
            dateDebut: v.dateDebut,
            dateFin: v.dateFin,
            options: v.options,
            codePromo: promo.code || undefined
        })
            .then(r => {
                if (n === appel.current) setRecap(r);
            })
            .catch(e => {
                if (n === appel.current) {
                    setRecap(null);
                    if (e.champ === "codePromo") setPromo({ code: "", message: "", erreur: e.message });
                }
            });
    }, [v.idCaravane, v.dateDebut, v.dateFin, v.options.join(","), promo.code, dispo?.disponible]); // eslint-disable-line react-hooks/exhaustive-deps

    // RG6.2 : moins de 7 jours => paiement en 1 fois seulement
    useEffect(() => {
        if (recap && !recap.plusieursFois && v.nbEcheances !== "1") formulaire.changer("nbEcheances", "1");
    }, [recap]); // eslint-disable-line react-hooks/exhaustive-deps

    const appliquer = async () => {
        const code = v.codePromo.trim();
        if (code.length < 3 || code.length > 20) {
            setPromo({ code: "", message: "", erreur: "Ce code n’est pas valide." });
            return;
        }
        try {
            const r = await api("/codes-promo/verifier/" + encodeURIComponent(code));
            setPromo({ code, message: r.message, erreur: "" });
        } catch (e) {
            setPromo({ code: "", message: "", erreur: e.message });
        } // RG5.2 : le total ne change pas
    };

    const toggleOption = idOption =>
        formulaire.changer(
            "options",
            v.options.includes(idOption) ? v.options.filter(o => o !== idOption) : [...v.options, idOption]
        );

    const valider = x => ({
        idCaravane: !x.idCaravane ? "Choisissez une caravane." : "",
        dateDebut: !datesOk
            ? "Choisissez des dates valides."
            : dispo && !dispo.disponible
              ? dispo.message
              : "",
        typeActivite: !x.typeActivite ? "Choisissez un type d’activité et une zone." : "",
        idZone: !x.idZone ? "Choisissez un type d’activité et une zone." : "",
        prenom: !nomValide(x.prenom) || /[0-9]/.test(x.prenom) ? "Indiquez votre prénom et votre nom." : "",
        nom: !nomValide(x.nom) || /[0-9]/.test(x.nom) ? "Indiquez votre prénom et votre nom." : "",
        email: !emailValide(x.email) ? "L’adresse e-mail doit contenir @ et une adresse valide." : "",
        telephone: !telephoneValide(x.telephone) ? "Vérifiez votre numéro de téléphone (10 chiffres)." : "",
        conditionsAcceptees: !x.conditionsAcceptees ? "Vous devez accepter les conditions de location." : ""
    });

    // "Confirmer et payer" : la caravane est bloquee 30 minutes (RG8), puis paiement (RG7)
    const payer = formulaire.soumettre(valider, async x => {
        let idRes = idReservation;
        if (!idRes) {
            const r = await api("/reservations", "POST", {
                idCaravane: Number(x.idCaravane),
                dateDebut: x.dateDebut,
                dateFin: x.dateFin,
                typeActivite: x.typeActivite,
                idZone: Number(x.idZone),
                options: x.options,
                prenom: x.prenom,
                nom: x.nom,
                email: x.email,
                telephone: x.telephone,
                nomActivite: x.nomActivite || undefined,
                remarques: x.remarques || undefined,
                codePromo: promo.code || undefined,
                conditionsAcceptees: x.conditionsAcceptees
            });
            idRes = r.idReservation;
            setIdReservation(idRes);
        }
        const p = await api("/paiements", "POST", {
            idReservation: idRes,
            nbEcheances: Number(x.nbEcheances),
            conditionsAcceptees: x.conditionsAcceptees
        });
        setConfirmation(p);
        window.scrollTo({ top: 0 });
    });

    // RG10.1 : apres le paiement, la page est remplacee par la confirmation
    if (confirmation)
        return (
            <main className="wrap section narrow center">
                <CheckCircle size={48} className="ok-icon" />
                <h1>Réservation enregistrée</h1>
                <p>
                    Numéro de réservation : <strong>{confirmation.idReservation}</strong>
                </p>
                <p>
                    Du {dateFr(confirmation.dateDebut)} au {dateFr(confirmation.dateFin)}
                </p>
                <p>
                    Montant payé : <strong>{dirhams(confirmation.montantPaye)}</strong> (total{" "}
                    {dirhams(confirmation.total)})
                </p>
                {confirmation.echeancier.length > 1 && (
                    <ul className="plain">
                        {confirmation.echeancier.map(e => (
                            <li key={e.numero}>
                                Échéance {e.numero} : {dirhams(e.montant)} le {dateFr(e.date)}
                            </li>
                        ))}
                    </ul>
                )}
                <p>Un e-mail de confirmation et le reçu ont été envoyés à votre adresse.</p>
                <Link className="btn" to="/mes-reservations">
                    Mes réservations
                </Link>
            </main>
        );

    const echeances = recap?.echeanciers?.[v.nbEcheances] || [];
    const aPayer = echeances[0]?.montant;
    const nomCaravane =
        caravane.donnees?.nom ||
        (caravanes.donnees || []).find(c => String(c.idCaravane) === String(v.idCaravane))?.nom;

    return (
        <main className="wrap section">
            <h1>Réservation et paiement</h1>
            <div className="resa-layout">
                <form onSubmit={payer} noValidate>
                    <fieldset className="panel step" disabled={!!idReservation}>
                        <legend>1. Dates et lieu</legend>
                        {!id && (
                            <Champ
                                formulaire={formulaire}
                                nom="idCaravane"
                                libelle="Caravane"
                                obligatoire
                                choix={[
                                    { value: "", label: "Choisir une caravane" },
                                    ...(caravanes.donnees || []).map(c => ({
                                        value: String(c.idCaravane),
                                        label: `${c.nom} – ${dirhams(c.prixJournalier)} par jour`
                                    }))
                                ]}
                            />
                        )}
                        {id && nomCaravane && (
                            <p>
                                Caravane : <strong>{nomCaravane}</strong>
                            </p>
                        )}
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
                        {dispo && <p className={dispo.disponible ? "success" : "error"}>{dispo.message}</p>}
                        <div className="row2">
                            <Champ
                                formulaire={formulaire}
                                nom="typeActivite"
                                libelle="Type d’activité"
                                obligatoire
                                choix={[
                                    { value: "", label: "Choisir" },
                                    ...ACTIVITES.map(a => ({ value: a, label: a }))
                                ]}
                            />
                            <Champ
                                formulaire={formulaire}
                                nom="idZone"
                                libelle="Zone"
                                obligatoire
                                choix={[
                                    { value: "", label: "Choisir une zone" },
                                    ...(zones.donnees || []).map(z => ({
                                        value: String(z.idZone),
                                        label: z.nom
                                    }))
                                ]}
                            />
                        </div>
                    </fieldset>

                    <fieldset className="panel step" disabled={!!idReservation}>
                        <legend>2. Options</legend>
                        {(options.donnees || []).length === 0 && (
                            <p className="hint">Aucune option proposée pour le moment.</p>
                        )}
                        {(options.donnees || []).map(o => (
                            <label className="check" key={o.idOption}>
                                <input
                                    type="checkbox"
                                    checked={v.options.includes(o.idOption)}
                                    onChange={() => toggleOption(o.idOption)}
                                />{" "}
                                {o.nom} (+ {dirhams(o.prix)})
                            </label>
                        ))}
                    </fieldset>

                    <fieldset className="panel step" disabled={!!idReservation}>
                        <legend>3. Vos informations</legend>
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
                        <Champ
                            formulaire={formulaire}
                            nom="nomActivite"
                            libelle="Nom de l’activité"
                            maxLength={100}
                        />
                        <Champ
                            formulaire={formulaire}
                            nom="remarques"
                            libelle="Remarques"
                            type="textarea"
                            maxLength={500}
                            aide={`${v.remarques.length} / 500 caractères`}
                        />
                    </fieldset>

                    <fieldset className="panel step">
                        <legend>4. Paiement</legend>
                        <div className="field">
                            <span className="label">Modalité de paiement *</span>
                            <div className="radios">
                                {["1", "2", "3"].map(n => (
                                    <label className="check" key={n}>
                                        <input
                                            type="radio"
                                            name="nbEcheances"
                                            value={n}
                                            checked={v.nbEcheances === n}
                                            disabled={n !== "1" && recap && !recap.plusieursFois}
                                            onChange={() => formulaire.changer("nbEcheances", n)}
                                        />{" "}
                                        En {n} fois
                                    </label>
                                ))}
                            </div>
                            {recap && !recap.plusieursFois && (
                                <p className="field-error">
                                    Le paiement en plusieurs fois n’est pas disponible pour cette date.
                                </p>
                            )}
                            {formulaire.erreurs.nbEcheances && (
                                <p className="field-error">{formulaire.erreurs.nbEcheances}</p>
                            )}
                        </div>
                        <div className="promo-line">
                            <Champ
                                formulaire={formulaire}
                                nom="codePromo"
                                libelle="Code promo"
                                maxLength={20}
                            />
                            <button type="button" className="outline" onClick={appliquer}>
                                Appliquer
                            </button>
                        </div>
                        {promo.message && <p className="success">{promo.message}</p>}
                        {promo.erreur && <p className="field-error">{promo.erreur}</p>}
                        <p className="secure-note">
                            Paiement par carte bancaire dans le formulaire sécurisé du Centre Monétique
                            Interbancaire. <strong>Mode simulation :</strong> le formulaire du Centre
                            Monétique Interbancaire n’est pas encore branché, aucune carte n’est demandée ni
                            débitée. Cara’Resto n’enregistre jamais les données de la carte.
                        </p>
                        {/* Conditions de location (Charte) : affichées ici, avant la case à cocher de la règle RG9 */}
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
                        {idReservation && (
                            <p className="hint">
                                Réservation n° {idReservation} : la caravane reste bloquée 30 minutes. Vos
                                informations sont conservées, vous pouvez réessayer le paiement.
                            </p>
                        )}
                        <Message erreur={formulaire.erreurGenerale} />
                        {/* RG11 : bouton desactive pendant le traitement ; RG1.3 : bloque si deja reservee */}
                        <button
                            className="btn wide"
                            type="submit"
                            disabled={formulaire.envoiEnCours || (dispo && !dispo.disponible)}
                        >
                            {formulaire.envoiEnCours
                                ? "Paiement en cours…"
                                : `Confirmer et payer${aPayer ? " " + dirhams(aPayer) : ""}`}
                        </button>
                    </fieldset>
                </form>

                <aside className="panel recap" aria-live="polite">
                    <h2>Récapitulatif</h2>
                    {!recap ? (
                        <p className="hint">
                            Choisissez une caravane et des dates disponibles pour voir le prix.
                        </p>
                    ) : (
                        <>
                            {nomCaravane && (
                                <p>
                                    <strong>{nomCaravane}</strong>
                                </p>
                            )}
                            <dl>
                                <dt>Nombre de jours</dt>
                                <dd>{recap.nbJours}</dd>
                                <dt>Prix par jour</dt>
                                <dd>{dirhams(recap.prixJournalier)}</dd>
                                <dt>Prix de la location</dt>
                                <dd>{dirhams(recap.prixLocation)}</dd>
                                {recap.options.map(o => (
                                    <React.Fragment key={o.idOption}>
                                        <dt>{o.nom}</dt>
                                        <dd>{dirhams(o.prix)}</dd>
                                    </React.Fragment>
                                ))}
                                {recap.remise > 0 && (
                                    <>
                                        <dt>Remise</dt>
                                        <dd>− {dirhams(recap.remise)}</dd>
                                    </>
                                )}
                                <dt className="total">Total</dt>
                                <dd className="total">{dirhams(recap.total)}</dd>
                            </dl>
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

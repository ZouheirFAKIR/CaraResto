// Page Mes réservations (espace client, ouverte depuis le menu du header) :
// liste des réservations (Khadija), modification (Zouheir), annulation (Aboubakar), échéances (Fati)
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import {
    useDonnees,
    useFormulaire,
    Champ,
    CaseACocher,
    Message,
    dirhams,
    dateFr,
    aujourdhui
} from "../composants/commun";

const STATUTS = { en_attente: "En attente de paiement", confirmee: "Confirmée", annulee: "Annulée" };

// Modifier les dates (dossier de Zouheir : jusqu'à 48 heures avant le début)
function ModifierReservation({ r, fermer, recharger }) {
    const formulaire = useFormulaire({
        dateDebut: String(r.dateDebut).slice(0, 10),
        dateFin: String(r.dateFin).slice(0, 10)
    });
    const [apercu, setApercu] = useState(null),
        [confirmation, setConfirmation] = useState("");
    const dates = x => ({
        dateDebut:
            !x.dateDebut || x.dateDebut < aujourdhui() || !x.dateFin || x.dateFin < x.dateDebut
                ? "Choisissez des dates valides."
                : ""
    });

    // Etapes 4-5 : verification et recapitulatif (ancien prix / nouveau prix)
    const verifier = formulaire.soumettre(dates, async x =>
        setApercu(await api(`/reservations/${r.idReservation}/modification/apercu`, "POST", x))
    );
    // Etapes 6-8 : confirmation
    const confirmer = formulaire.soumettre(dates, async x => {
        const res = await api(`/reservations/${r.idReservation}`, "PUT", x);
        setConfirmation(
            res.difference > 0
                ? `Réservation modifiée. Supplément payé : ${dirhams(res.difference)}.`
                : res.difference < 0
                    ? `Réservation modifiée. ${dirhams(-res.difference)} vous seront remboursés.`
                    : "Réservation modifiée."
        );
        setApercu(null);
        recharger();
    });

    return (
        <div className="edit-box">
            {!apercu ? (
                <form onSubmit={verifier} noValidate className="row3">
                    <Champ
                        formulaire={formulaire}
                        nom="dateDebut"
                        libelle="Nouvelle date de début"
                        type="date"
                        min={aujourdhui()}
                    />
                    <Champ
                        formulaire={formulaire}
                        nom="dateFin"
                        libelle="Nouvelle date de fin"
                        type="date"
                        min={formulaire.valeurs.dateDebut || aujourdhui()}
                    />
                    <button className="btn" disabled={formulaire.envoiEnCours}>
                        Vérifier
                    </button>
                </form>
            ) : (
                <div>
                    <p>
                        Ancien prix : <strong>{dirhams(apercu.ancienPrix)}</strong> · Nouveau prix :{" "}
                        <strong>{dirhams(apercu.nouveauPrix)}</strong>
                    </p>
                    {r.statut === "confirmee" && apercu.difference > 0 && (
                        <p>
                            Le supplément de {dirhams(apercu.difference)} sera payé par carte bancaire (mode
                            simulation).
                        </p>
                    )}
                    {r.statut === "confirmee" && apercu.difference < 0 && (
                        <p>La différence de {dirhams(-apercu.difference)} vous sera remboursée.</p>
                    )}
                    <div className="actions">
                        <button className="btn" onClick={confirmer} disabled={formulaire.envoiEnCours}>
                            Confirmer la modification
                        </button>
                        {/* A4 : le client ne confirme pas, la reservation initiale est conservee */}
                        <button className="outline" onClick={() => setApercu(null)}>
                            Annuler
                        </button>
                    </div>
                </div>
            )}
            <Message
                erreur={formulaire.erreurGenerale || formulaire.erreurs.dateDebut}
                message={confirmation}
            />
            <button className="link-btn" onClick={fermer}>
                Fermer
            </button>
        </div>
    );
}

// Paiement d'une reservation encore bloquee (moins de 30 minutes, RG8)
function PayerAttente({ r, recharger }) {
    const formulaire = useFormulaire({ nbEcheances: "1", conditionsAcceptees: false });
    const payer = formulaire.soumettre(
        x => ({
            conditionsAcceptees: !x.conditionsAcceptees
                ? "Vous devez accepter les conditions de location."
                : ""
        }),
        async x => {
            await api("/paiements", "POST", {
                idReservation: r.idReservation,
                nbEcheances: Number(x.nbEcheances),
                conditionsAcceptees: true
            });
            recharger();
        }
    );
    return (
        <form className="edit-box row3" onSubmit={payer} noValidate>
            <Champ
                formulaire={formulaire}
                nom="nbEcheances"
                libelle="Modalité de paiement"
                choix={[1, 2, 3].map(n => ({ value: String(n), label: `En ${n} fois` }))}
            />
            <CaseACocher
                formulaire={formulaire}
                nom="conditionsAcceptees"
                libelle="J’accepte les conditions de location"
            />
            <button className="btn" disabled={formulaire.envoiEnCours}>
                Confirmer et payer
            </button>
            <Message erreur={formulaire.erreurGenerale || formulaire.erreurs.nbEcheances} />
        </form>
    );
}

export default function MesReservations() {
    const resas = useDonnees("/reservations/mes-reservations");
    const paiements = useDonnees("/paiements/mes-paiements");
    const [enModification, setEnModification] = useState(null),
        [messages, setMessages] = useState({});

    const annuler = async r => {
        // Etape 5 du dossier Aboubakar : le client confirme l'annulation
        if (!window.confirm("Confirmer l’annulation ? Si vous avez payé, vous serez remboursé en totalité."))
            return;
        try {
            const x = await api(`/reservations/${r.idReservation}/annulation`, "POST");
            setMessages({ [r.idReservation]: { message: x.message } });
            resas.recharger();
            paiements.recharger();
        } catch (e) {
            setMessages({ [r.idReservation]: { erreur: e.message } });
        }
    };
    const payerEcheance = async e => {
        try {
            await api("/paiements/echeances/" + e.idEcheance, "POST");
            paiements.recharger();
        } catch (err) {
            setMessages({ ["e" + e.idEcheance]: { erreur: err.message } });
        }
    };

    const liste = resas.donnees || [];
    return (
        <main className="wrap section">
            <span className="eyebrow">Espace client</span>
            <h1>Mes réservations</h1>
            <Message erreur={resas.erreur} />
            {!resas.chargement && !liste.length && !resas.erreur && (
                <div className="empty">
                    <h3>Aucune réservation</h3>
                    <Link className="btn" to="/catalogue">
                        Voir le catalogue
                    </Link>
                </div>
            )}
            {liste.map(r => {
                const bloquee = r.statut === "en_attente" && Number(r.bloqueeValide) === 1;
                return (
                    <article className="record" key={r.idReservation}>
                        <div>
                            <h3>
                                N° {r.idReservation} · {r.caravane}
                            </h3>
                            <p>
                                Du {dateFr(r.dateDebut)} au {dateFr(r.dateFin)} · {r.typeActivite || ""}{" "}
                                {r.zone ? "· " + r.zone : ""} · {dirhams(r.prixTotal)}
                            </p>
                            {r.options && <p className="hint">Options : {r.options}</p>}
                            <span className="tag">
                                {r.statut === "en_attente" && !bloquee
                                    ? "Non confirmée (délai de paiement dépassé)"
                                    : STATUTS[r.statut] || r.statut}
                            </span>
                        </div>
                        <div className="actions">
                            {Number(r.modifiable) === 1 && (r.statut === "confirmee" || bloquee) && (
                                <button
                                    className="outline"
                                    onClick={() =>
                                        setEnModification(
                                            enModification === r.idReservation ? null : r.idReservation
                                        )
                                    }
                                >
                                    Modifier
                                </button>
                            )}
                            {Number(r.annulable) === 1 && ["en_attente", "confirmee"].includes(r.statut) && (
                                <button className="outline" onClick={() => annuler(r)}>
                                    Annuler
                                </button>
                            )}
                        </div>
                        {Number(r.modifiable) === 0 &&
                            (r.statut === "confirmee" || bloquee) && (
                                <p className="hint">
                                    Le délai pour modifier cette réservation est dépassé
                                </p>
                            )}

                        <Message {...(messages[r.idReservation] || {})} />
                        {bloquee && (
                            <PayerAttente
                                r={r}
                                recharger={() => {
                                    resas.recharger();
                                    paiements.recharger();
                                }}
                            />
                        )}
                        {enModification === r.idReservation && (
                            <ModifierReservation
                                r={r}
                                fermer={() => setEnModification(null)}
                                recharger={() => {
                                    resas.recharger();
                                    paiements.recharger();
                                }}
                            />
                        )}
                    </article>
                );
            })}

            <h2>Mes échéances</h2>
            <Message erreur={paiements.erreur} />
            {(paiements.donnees || []).length === 0 && !paiements.erreur && (
                <p className="hint">Aucune échéance.</p>
            )}
            {(paiements.donnees || []).map(e => (
                <article className="record" key={e.idEcheance}>
                    <p>
                        Réservation n° {e.idReservation} · {dateFr(e.dateEcheance)} ·{" "}
                        {dirhams(e.montantEcheance)} ·{" "}
                        {e.statutEcheance === "payee"
                            ? "Payée"
                            : e.statutEcheance === "en_attente"
                                ? "À payer"
                                : e.statutEcheance}
                    </p>
                    {e.statutEcheance === "en_attente" && (
                        <button className="outline" onClick={() => payerEcheance(e)}>
                            Payer cette échéance
                        </button>
                    )}
                    <Message {...(messages["e" + e.idEcheance] || {})} />
                </article>
            ))}
        </main>
    );
}

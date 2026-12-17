// Page Support et assistance (cahier des charges de Zakaria)
import React, { useEffect, useState } from "react";
import { api, API_URL } from "../api";
import {
    useConnexion,
    useDonnees,
    useFormulaire,
    Champ,
    CaseACocher,
    Message,
    CoordonneesContact,
    emailValide,
    telephoneValide,
    dateFr
} from "../composants/commun";

// RG9 : reservations, paiements, annulations, pannes et autorisations de stationnement.
// Les reponses reprennent les regles de la charte et du cahier des charges.
const FAQ = [
    [
        "Comment réserver une caravane ?",
        "Choisissez une caravane dans le catalogue, connectez-vous, indiquez vos dates, votre activité et votre zone, puis payez en ligne. La caravane est bloquée 30 minutes pendant le paiement."
    ],
    [
        "Comment payer ma réservation ?",
        "Le paiement se fait uniquement par carte bancaire, dans le formulaire sécurisé du Centre Monétique Interbancaire, en 1, 2 ou 3 fois. Cara’Resto n’enregistre jamais les données de votre carte."
    ],
    [
        "Puis-je payer en plusieurs fois ?",
        "Oui, en 2 ou 3 fois. Si la location commence dans moins de 7 jours, seul le paiement en 1 fois est possible."
    ],
    [
        "Puis-je modifier ma réservation ?",
        "Oui, depuis « Mes réservations », jusqu’à 48 heures avant le début de la location. Le nouveau prix est calculé : vous payez le supplément ou la différence vous est remboursée."
    ],
    [
        "Comment annuler une réservation ?",
        "L’annulation est possible dans les 24 heures qui suivent la réservation, depuis « Mes réservations », avec un remboursement total."
    ],
    [
        "Que faire en cas de panne pendant la location ?",
        "Appelez le numéro d’urgence, disponible 24 heures sur 24 et 7 jours sur 7. Le technicien analyse le problème et intervient sur place, ou nous vous proposons une caravane de remplacement selon les disponibilités."
    ],
    [
        "Faut-il une autorisation de stationnement ?",
        "Les impôts sur les emplacements temporaires sont versés directement aux agents compétents par le locataire de la caravane. Cara’Resto ne les encaisse pas."
    ]
];
// Les 4 étapes de la maquette, en cas de panne (règle RG8)
const ETAPES_PANNE = [
    ["Signalez", "Décrivez la panne ou la difficulté par téléphone, WhatsApp ou avec le formulaire."],
    ["Diagnostic", "Le technicien analyse le problème avec vous."],
    [
        "Intervention",
        "Le technicien intervient sur place, ou une caravane de remplacement vous est proposée."
    ],
    ["Suivi", "Vous recevez une confirmation et nous vérifions que tout fonctionne."]
];
const SUJETS = ["Réservation", "Paiement", "Panne ou problème technique", "Autre"];

function EtatServices() {
    const [serveurEnLigne, setServeurEnLigne] = useState(null);
    useEffect(() => {
        fetch(API_URL)
            .then(r => setServeurEnLigne(r.ok))
            .catch(() => setServeurEnLigne(false));
    }, []);
    const etat = b => (b === null ? "Vérification…" : b ? "Opérationnel" : "Indisponible");
    return (
        <ul className="status-list">
            <li>
                <span className={"dot " + (serveurEnLigne ? "on" : "off")} /> Réservation en ligne :{" "}
                {etat(serveurEnLigne)}
            </li>
            <li>
                <span className={"dot " + (serveurEnLigne ? "on" : "off")} /> Paiement sécurisé :{" "}
                {serveurEnLigne ? "Mode simulation" : etat(serveurEnLigne)}
            </li>
            <li>
                <span className="dot on" /> Assistance en cas de panne : 24 h/24, 7 j/7
            </li>
        </ul>
    );
}

export default function SupportAssistance() {
    const { utilisateur } = useConnexion();
    const [q, setQ] = useState(""),
        [ouverte, setOuverte] = useState(null),
        [confirmation, setConfirmation] = useState("");
    const mesDemandes = useDonnees(utilisateur?.role === "client" ? "/assistance" : null);

    // Le lien « Questions fréquentes » du footer (RG2 de Zouheir) descend jusqu'à la partie
    // id="questions-frequentes" ci-dessous : c'est géré pour toutes les pages dans App.jsx.

    const vide = {
        nomComplet: utilisateur ? `${utilisateur.prenom} ${utilisateur.nom}` : "",
        email: utilisateur?.email || "",
        telephone: utilisateur?.telephone || "",
        sujet: "Autre",
        message: "",
        consentement: false
    };
    const formulaire = useFormulaire(vide);
    const envoyer = formulaire.soumettre(
        v => ({
            nomComplet: !v.nomComplet.trim() ? "Indiquez votre nom complet" : "", // RG1.2
            email: !emailValide(v.email) ? "Adresse e-mail invalide" : "", // RG2.2
            telephone: v.telephone && !telephoneValide(v.telephone) ? "Numéro de téléphone invalide" : "", // RG3.2
            message: !v.message.trim() ? "Décrivez votre demande" : "", // RG5.2
            consentement: !v.consentement ? "Vous devez accepter la politique de confidentialité" : "" // RG6.1
        }),
        async v => {
            const r = await api("/assistance", "POST", { ...v, telephone: v.telephone || undefined });
            setConfirmation(r.message); // RG7.1
            formulaire.setValeurs(vide); // les champs du formulaire sont vides
            mesDemandes.recharger();
        }
    );

    // RG10 : recherche par mot-cle
    const mot = q.trim().toLowerCase();
    const questions = FAQ.filter(([a, b]) => !mot || (a + " " + b).toLowerCase().includes(mot));

    return (
        <main className="wrap section">
            <section className="support-hero">
                <div>
                    <span className="eyebrow">Support et assistance</span>
                    <h1>Comment pouvons-nous vous aider ?</h1>
                    <input
                        aria-label="Rechercher une information"
                        placeholder="Rechercher : paiement, panne, annulation…"
                        value={q}
                        onChange={e => setQ(e.target.value)}
                    />
                </div>
                <div>
                    <h2>État des services</h2>
                    <EtatServices />
                </div>
            </section>

            {/* Maquette : « En cas de problème, comment ça marche » (règle RG8.2) */}
            <section className="section">
                <h2>En cas de problème, comment ça marche</h2>
                <div className="steps">
                    {ETAPES_PANNE.map(([titre, texte], i) => (
                        <article key={titre}>
                            <b>{i + 1}</b>
                            <h3>{titre}</h3>
                            <p>{texte}</p>
                        </article>
                    ))}
                </div>
            </section>

            <div className="support-bottom">
                <section className="faq" id="questions-frequentes">
                    <h2>Questions fréquentes</h2>
                    {questions.length === 0 && (
                        <p className="hint">Aucun résultat. Écrivez-nous avec le formulaire.</p>
                    )}
                    {/* RG9.1 : un clic affiche la reponse, un nouveau clic la referme */}
                    {questions.map(([a, b]) => (
                        <div className="faq-item" key={a}>
                            <button
                                type="button"
                                className="faq-q"
                                aria-expanded={ouverte === a}
                                onClick={() => setOuverte(ouverte === a ? null : a)}
                            >
                                {a}
                            </button>
                            {ouverte === a && <p>{b}</p>}
                        </div>
                    ))}
                </section>
                <aside className="support-contact">
                    <h3>Nous contacter</h3>
                    <CoordonneesContact urgence />
                </aside>
            </div>

            <section className="wrap-inner">
                <h2>Écrivez-nous</h2>
                <form className="panel" onSubmit={envoyer} noValidate>
                    <Champ
                        formulaire={formulaire}
                        nom="nomComplet"
                        libelle="Nom complet"
                        obligatoire
                        autoComplete="name"
                    />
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
                        maxLength={10}
                        aide="10 chiffres (facultatif)"
                    />
                    <Champ
                        formulaire={formulaire}
                        nom="sujet"
                        libelle="Sujet"
                        choix={SUJETS.map(s => ({ value: s, label: s }))}
                    />
                    <Champ
                        formulaire={formulaire}
                        nom="message"
                        libelle="Message"
                        type="textarea"
                        obligatoire
                    />
                    <CaseACocher
                        formulaire={formulaire}
                        nom="consentement"
                        libelle={
                            <>
                                J’accepte la <a href="/confidentialite">politique de confidentialité</a>
                            </>
                        }
                    />
                    <Message erreur={formulaire.erreurGenerale} message={confirmation} />
                    <button className="btn" disabled={formulaire.envoiEnCours}>
                        {formulaire.envoiEnCours ? "Envoi…" : "Envoyer ma demande"}
                    </button>
                </form>
            </section>

            {utilisateur?.role === "client" && (
                <section>
                    <h2>Mes demandes</h2>
                    {(mesDemandes.donnees || []).length === 0 && <p className="hint">Aucune demande.</p>}
                    {(mesDemandes.donnees || []).map(t => (
                        <article className="record" key={t.idDemande}>
                            <div>
                                <h3>{t.sujet}</h3>
                                <p>{t.description}</p>
                                <small>{dateFr(t.dateCreation)}</small>
                            </div>
                            <span className="tag">
                                {t.statut === "ouverte"
                                    ? "Ouverte"
                                    : t.statut === "en_cours"
                                      ? "En cours"
                                      : "Clôturée"}
                            </span>
                        </article>
                    ))}
                </section>
            )}
        </main>
    );
}

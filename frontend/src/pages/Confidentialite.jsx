// Page Politique de confidentialité (cahier des charges de Charlotte) : 10 parties, sommaire à gauche (RG9)
import React, { useEffect, useState } from "react";
import { useDonnees, Message, dateFr } from "../composants/commun";

const PARTIES = [
    ["responsable", "Qui est responsable de vos données"],
    ["donnees", "Les données que nous collectons"],
    ["finalites", "Pourquoi nous les utilisons"],
    ["paiement", "Paiement"],
    ["partage", "Avec qui nous les partageons"],
    ["conservation", "Durée de conservation"],
    ["droits", "Vos droits"],
    ["cookies", "Cookies"],
    ["securite", "Sécurité"],
    ["modifications", "Modifications"]
];
const FORMES = {
    SARL: "société à responsabilité limitée",
    "SARL AU": "société à responsabilité limitée à associé unique",
    SA: "société anonyme"
};

export default function Confidentialite() {
    const { donnees: p, erreur } = useDonnees("/societe");
    const [active, setActive] = useState("responsable");

    // RG9 : la partie consultee est mise en evidence dans le sommaire
    useEffect(() => {
        const obs = new IntersectionObserver(
            entries => {
                const visible = entries
                    .filter(e => e.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
                if (visible) setActive(visible.target.id);
            },
            { rootMargin: "-20% 0px -70% 0px" }
        );
        PARTIES.forEach(([id]) => {
            const el = document.getElementById(id);
            if (el) obs.observe(el);
        });
        return () => obs.disconnect();
    }, [p]);

    if (erreur)
        return (
            <main className="wrap section">
                <Message erreur={erreur} />
            </main>
        );
    if (!p)
        return (
            <main className="wrap section">
                <p>Chargement…</p>
            </main>
        );
    const v = x => (x ? x : <em className="todo">à compléter</em>);
    const email = p.emailContact ? <a href={"mailto:" + p.emailContact}>{p.emailContact}</a> : v();

    return (
        <main className="wrap section privacy">
            <aside className="sommaire">
                <h2>Sommaire</h2>
                <ol>
                    {PARTIES.map(([id, t]) => (
                        <li key={id}>
                            <a href={"#" + id} className={active === id ? "active" : ""}>
                                {t}
                            </a>
                        </li>
                    ))}
                </ol>
            </aside>
            <article>
                <h1>Politique de confidentialité</h1>
                <p className="hint">
                    Dernière mise à jour : {p.dateMiseAJour ? dateFr(p.dateMiseAJour) : v()}
                </p>
                {/* RG1, RG5, RG10 : la page ne peut pas etre publiee s'il manque une information */}
                {!p.publiable && (
                    <p className="warning">
                        Page non publiable en l’état : des informations officielles de la société manquent (
                        {p.manquants.length}). L’administrateur doit les saisir dans Administration › Société,
                        à partir des documents officiels (RG11).
                    </p>
                )}

                <section id="responsable">
                    <h2>1. Qui est responsable de vos données</h2>
                    <p>
                        Le responsable du traitement est {v(p.nomSociete)},{" "}
                        {p.formeJuridique ? FORMES[p.formeJuridique] : v()} au capital de{" "}
                        {p.capital ? Number(p.capital).toLocaleString("fr-MA") + " dirhams" : v()},
                        immatriculée au registre du commerce de {v(p.villeRegistre)} sous le numéro{" "}
                        {v(p.numeroRegistre)}, identifiant commun de l’entreprise {v(p.identifiantCommun)},
                        dont le siège est situé {v(p.adresse)}.
                    </p>
                    <p>
                        Le traitement des données du site a été déclaré à la Commission Nationale de contrôle
                        de la protection des Données à caractère Personnel sous le numéro{" "}
                        {v(p.numeroDeclaration)}, conformément à la loi numéro 09-08.
                    </p>
                </section>

                <section id="donnees">
                    <h2>2. Les données que nous collectons</h2>
                    <ul>
                        <li>
                            Compte : nom, prénom, adresse e-mail, téléphone, profil (locataire individuel,
                            restaurateur ou locataire de plusieurs caravanes), mot de passe enregistré
                            chiffré.
                        </li>
                        <li>
                            Réservations : dates, type d’activité, zone, options, nom de l’activité,
                            remarques.
                        </li>
                        <li>Paiements : statut et montant de la transaction uniquement.</li>
                        <li>
                            Demandes d’assistance et de contact : nom complet, e-mail, téléphone, message.
                        </li>
                        <li>
                            Connexions : date, résultat, type d’appareil et adresse internet, pour repérer les
                            comportements suspects.
                        </li>
                    </ul>
                    <p>
                        Aucune donnée personnelle n’est demandée sur la page d’accueil ni pour rechercher une
                        caravane.
                    </p>
                </section>

                <section id="finalites">
                    <h2>3. Pourquoi nous les utilisons</h2>
                    <p>
                        Gérer votre compte et vos réservations, encaisser les paiements, vous envoyer les
                        confirmations et les reçus, répondre à vos demandes d’assistance et de contact, et
                        sécuriser l’accès au site.
                    </p>
                </section>

                <section id="paiement">
                    <h2>4. Paiement</h2>
                    <p>
                        Le paiement est traité par le {p.prestatairePaiement}. Cara’Resto n’enregistre jamais
                        les données de votre carte bancaire : seuls le statut et le montant de la transaction
                        sont conservés.
                    </p>
                </section>

                <section id="partage">
                    <h2>5. Avec qui nous les partageons</h2>
                    <ul>
                        <li>{p.prestatairePaiement}, pour le paiement ;</li>
                        <li>l’hébergeur du site : {v(p.hebergeur)} ;</li>
                        <li>l’outil d’envoi d’e-mails : {v(p.outilEmail)}.</li>
                    </ul>
                    {/* RG7 */}
                    {Number(p.hebergeurHorsMaroc) === 1 && (
                        <p>
                            Certaines données sont hébergées hors du Maroc. Ce transfert est soumis à
                            l’autorisation de la Commission nationale.
                        </p>
                    )}
                    <p>
                        Un employé de Cara’Resto voit seulement les données utiles à son rôle (assistance,
                        marketing ou administration).
                    </p>
                </section>

                <section id="conservation">
                    <h2>6. Durée de conservation</h2>
                    <ul>
                        <li>
                            Compte client : {p.conservationCompteAns} ans après le dernier contact, puis
                            suppression ou anonymisation.
                        </li>
                        <li>Contrats et factures : {p.conservationComptableAns} ans (obligation légale).</li>
                        <li>
                            Demandes d’assistance : {p.conservationAssistanceAns} ans après leur clôture, puis
                            suppression définitive.
                        </li>
                        <li>
                            Données de prospection : {p.conservationProspectionAns} ans après le dernier
                            contact.
                        </li>
                    </ul>
                </section>

                <section id="droits">
                    <h2>7. Vos droits</h2>
                    <p>
                        Vous pouvez demander l’accès, la rectification, la suppression de vos données ou vous
                        opposer à leur traitement, en écrivant à {email}. Votre identité est vérifiée et une
                        réponse vous est donnée sous {p.delaiReponseJours} jours. Vous pouvez aussi vous
                        adresser à la Commission nationale. Pour ne plus recevoir nos offres, cliquez sur « Se
                        désinscrire » dans nos e-mails : l’envoi s’arrête sous 48 heures au maximum.
                    </p>
                </section>

                <section id="cookies">
                    <h2>8. Cookies</h2>
                    <p>
                        Le site dépose seulement les éléments indispensables à son fonctionnement (maintien de
                        votre connexion). Aucun cookie de mesure d’audience n’est déposé sans votre accord. Un
                        cookie ne dure jamais plus de {p.dureeCookiesMois} mois.
                    </p>
                </section>

                <section id="securite">
                    <h2>9. Sécurité</h2>
                    <p>
                        Connexion chiffrée sur tout le site, mots de passe enregistrés chiffrés, accès aux
                        données limité selon le rôle. Si une faille touche vos données, vous et la Commission
                        nationale êtes informés le plus vite possible.
                    </p>
                </section>

                <section id="modifications">
                    <h2>10. Modifications</h2>
                    <p>
                        Si cette politique change de façon importante, la date de mise à jour est modifiée et
                        vous êtes prévenu par e-mail ou dans votre espace client.
                    </p>
                </section>

                <div className="encadre">
                    <h3>Une question sur vos données ?</h3>
                    <p>Écrivez-nous à {email}.</p>
                </div>
            </article>
        </main>
    );
}

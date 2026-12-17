// Back office de l'administrateur. Seulement les écrans décrits dans nos cahiers des charges :
// - Caravanes (Khadija, back office RG6 à RG8)
// - Demandes d'assistance (Zakaria)
// - Remboursements à valider, Comptes, Suivi des connexions, Réinitialisations (Aboubakar)
// - Société : informations de la page Politique de confidentialité (Charlotte)
import React, { useState } from "react";
import { api } from "../api";
import { useDonnees, useFormulaire, Champ, Message, dirhams } from "../composants/commun";
import { TAILLES } from "../config";

const ouiNon = [
    { value: "1", label: "Oui" },
    { value: "0", label: "Non" }
];
const champ = (nom, libelle, autres = {}) => ({ nom, libelle, ...autres });

// Description de chaque onglet : titre, adresse de l'API, colonnes, formulaire et boutons.
// Une seule fonction (Liste) affiche n'importe quel onglet à partir de cette description.
const ONGLETS = {
    caravanes: {
        titre: "Caravanes",
        liste: "/caravanes/administration",
        ecriture: "/caravanes",
        id: "idCaravane",
        modifiable: true,
        retirer: "Retirer du catalogue",
        colonnes: [
            "idCaravane",
            "nom",
            "categorie",
            "taille",
            "zone",
            "prixJournalier",
            "statut",
            "controleAJour"
        ],
        champs: listes => [
            champ("nom", "Nom de la caravane"),
            champ("description", "Description", { type: "textarea" }),
            champ("immatriculation", "Immatriculation"),
            champ("idCategorie", "Catégorie", {
                choix: [
                    { value: "", label: "Choisir" },
                    ...(listes.categories || []).map(c => ({ value: String(c.idCategorie), label: c.nom }))
                ]
            }),
            champ("taille", "Taille", {
                choix: [
                    { value: "", label: "Choisir" },
                    ...Object.entries(TAILLES).map(([value, label]) => ({ value, label }))
                ]
            }),
            champ("capacite", "Capacité (personnes)", { type: "number" }),
            champ("prixJournalier", "Prix par jour (dirhams)", { type: "number" }),
            champ("statut", "Statut", {
                choix: [
                    { value: "disponible", label: "Disponible" },
                    { value: "reservee", label: "Réservée" },
                    { value: "maintenance", label: "En maintenance" }
                ]
            }),
            champ("controleAJour", "Contrôle sanitaire et de sécurité à jour", { choix: ouiNon }),
            champ("photo", "Photo (image JPG ou PNG, par exemple /caravanes/snack.jpg)"),
            champ("idZone", "Zone", {
                choix: [
                    { value: "", label: "Choisir" },
                    ...(listes.zones || []).map(z => ({ value: String(z.idZone), label: z.nom }))
                ]
            })
        ],
        nombres: ["idCategorie", "idZone", "capacite", "prixJournalier", "controleAJour"]
    },
    assistance: {
        titre: "Demandes d’assistance",
        liste: "/assistance",
        id: "idDemande",
        colonnes: ["idDemande", "dateCreation", "nomComplet", "email", "sujet", "description", "statut"],
        actions: [
            {
                libelle: "Affecter à un technicien",
                si: d => d.statut !== "cloturee",
                lancer: d => {
                    const idTechnicien = window.prompt("Numéro du technicien");
                    return idTechnicien
                        ? api(`/assistance/${d.idDemande}/affecter`, "PATCH", {
                              idTechnicien: Number(idTechnicien)
                          })
                        : null;
                }
            },
            {
                libelle: "Clôturer",
                si: d => d.statut !== "cloturee",
                lancer: d => api(`/assistance/${d.idDemande}/cloturer`, "PATCH")
            }
        ]
    },
    remboursements: {
        titre: "Remboursements",
        liste: "/paiements/remboursements",
        id: "idPaiement",
        colonnes: ["idPaiement", "idReservation", "prenom", "nom", "email", "montant", "statut"],
        actions: [
            {
                libelle: "Valider le remboursement",
                si: p => p.statut === "remboursement_demande",
                lancer: p => api(`/paiements/${p.idPaiement}/remboursement`, "PATCH")
            }
        ]
    },
    comptes: {
        titre: "Comptes",
        liste: "/administration/comptes",
        id: "idUtilisateur",
        colonnes: ["idUtilisateur", "prenom", "nom", "email", "role", "statutCompte", "dernierContact"],
        actions: [
            {
                libelle: "Suspendre",
                si: u => u.statutCompte === "actif",
                lancer: u =>
                    api(`/administration/comptes/${u.idUtilisateur}/statut`, "PATCH", { statut: "suspendu" })
            },
            {
                libelle: "Réactiver",
                si: u => u.statutCompte === "suspendu",
                lancer: u =>
                    api(`/administration/comptes/${u.idUtilisateur}/statut`, "PATCH", { statut: "actif" })
            },
            {
                libelle: "Débloquer",
                si: u => u.statutCompte !== "supprime",
                lancer: u => api(`/administration/comptes/${u.idUtilisateur}/debloquer`, "POST")
            },
            {
                libelle: "Fermer les sessions",
                si: u => u.statutCompte !== "supprime",
                lancer: u => api(`/administration/comptes/${u.idUtilisateur}/fermer-sessions`, "POST")
            },
            {
                libelle: "Supprimer",
                si: u => u.statutCompte !== "supprime",
                confirmer: true,
                lancer: u =>
                    api(`/administration/comptes/${u.idUtilisateur}/statut`, "PATCH", { statut: "supprime" })
            }
        ]
    },
    connexions: {
        titre: "Suivi des connexions",
        liste: "/administration/connexions",
        id: "idTentative",
        filtres: true
    },
    reinitialisations: {
        titre: "Réinitialisations",
        liste: "/administration/reinitialisations",
        id: "idDemande"
    },
    societe: { titre: "Société (confidentialité)" }
};

// Titres des colonnes
const TITRES = {
    idCaravane: "N°",
    idDemande: "N°",
    idPaiement: "N° paiement",
    idReservation: "N° réservation",
    idUtilisateur: "N°",
    idTentative: "N°",
    nom: "Nom",
    prenom: "Prénom",
    nomComplet: "Nom complet",
    categorie: "Catégorie",
    taille: "Taille",
    zone: "Zone",
    prixJournalier: "Prix par jour",
    statut: "Statut",
    statutCompte: "Statut",
    controleAJour: "Contrôle à jour",
    email: "E-mail",
    telephone: "Téléphone",
    sujet: "Sujet",
    description: "Message",
    dateCreation: "Date",
    resultat: "Résultat",
    dateTentative: "Date et heure",
    appareil: "Appareil",
    adresseIp: "Adresse internet",
    nombreEchecs: "Échecs de suite",
    dateDemande: "Date et heure",
    demandes24h: "Demandes (24 heures)",
    montant: "Montant",
    profil: "Profil",
    role: "Rôle",
    dateAcceptation: "Acceptation",
    dernierContact: "Dernier contact"
};

function afficherValeur(colonne, valeur) {
    if (valeur === null || valeur === undefined || valeur === "") return "—";
    if (["prixJournalier", "montant"].includes(colonne)) return dirhams(valeur);
    if (colonne === "controleAJour") return Number(valeur) ? "Oui" : "Non";
    return String(valeur).replaceAll("_", " ");
}

// Formulaire « Ajouter » ou « Modifier » une caravane
function Formulaire({ onglet, listes, depart, fermer, recharger }) {
    const champs = onglet.champs(listes);
    const formulaire = useFormulaire(
        Object.fromEntries(
            champs.map(c => [
                c.nom,
                depart[c.nom] === null || depart[c.nom] === undefined
                    ? c.choix
                        ? c.choix[0].value
                        : ""
                    : String(depart[c.nom])
            ])
        )
    );
    const [confirmation, setConfirmation] = useState("");
    const id = depart[onglet.id];
    const enregistrer = formulaire.soumettre(null, async v => {
        const donnees = { ...v };
        for (const k of onglet.nombres || []) donnees[k] = donnees[k] === "" ? null : Number(donnees[k]);
        const reponse = await api(onglet.ecriture + (id ? "/" + id : ""), id ? "PUT" : "POST", donnees);
        setConfirmation(reponse.message || "Enregistré");
        recharger();
        setTimeout(fermer, 600);
    });
    return (
        <form className="admin-form panel" onSubmit={enregistrer} noValidate>
            <h2>{id ? "Modifier" : "Ajouter"}</h2>
            <div className="grid2">
                {champs.map(c => (
                    <Champ key={c.nom} formulaire={formulaire} {...c} />
                ))}
            </div>
            <Message erreur={formulaire.erreurGenerale} message={confirmation} />
            <div className="actions">
                <button className="btn" disabled={formulaire.envoiEnCours}>
                    Enregistrer
                </button>
                <button type="button" className="outline" onClick={fermer}>
                    Fermer
                </button>
            </div>
        </form>
    );
}

// Tableau d'un onglet, avec ses boutons
function Liste({ cle }) {
    const onglet = ONGLETS[cle];
    const [filtres, setFiltres] = useState({ email: "", resultat: "", date: "" });
    const recherche = onglet.filtres
        ? new URLSearchParams(Object.fromEntries(Object.entries(filtres).filter(([, x]) => x))).toString()
        : "";
    const { donnees, erreur, recharger } = useDonnees(onglet.liste + (recherche ? "?" + recherche : ""));
    const categories = useDonnees(cle === "caravanes" ? "/categories" : null);
    const zones = useDonnees(cle === "caravanes" ? "/zones" : null);
    const [enModification, setEnModification] = useState(null);
    const [resultat, setResultat] = useState({});
    const lignes = Array.isArray(donnees) ? donnees : [];
    const colonnes = onglet.colonnes || Object.keys(lignes[0] || {});

    const lancer = async (action, ligne) => {
        if (action.confirmer && !window.confirm("Confirmer ?")) return;
        try {
            const reponse = await action.lancer(ligne);
            if (reponse) {
                setResultat({ message: reponse.message });
                recharger();
            }
        } catch (e) {
            setResultat({ erreur: e.message });
        }
    };

    return (
        <>
            {onglet.filtres && (
                <div className="filters">
                    <label>
                        Adresse e-mail
                        <input
                            value={filtres.email}
                            onChange={e => setFiltres({ ...filtres, email: e.target.value })}
                        />
                    </label>
                    <label>
                        Résultat
                        <select
                            value={filtres.resultat}
                            onChange={e => setFiltres({ ...filtres, resultat: e.target.value })}
                        >
                            <option value="">Tous</option>
                            <option value="reussie">Réussie</option>
                            <option value="identifiants_incorrects">Identifiants incorrects</option>
                            <option value="compte_bloque">Compte bloqué</option>
                            <option value="compte_suspendu">Compte suspendu</option>
                        </select>
                    </label>
                    <label>
                        Date
                        <input
                            type="date"
                            value={filtres.date}
                            onChange={e => setFiltres({ ...filtres, date: e.target.value })}
                        />
                    </label>
                </div>
            )}
            {onglet.ecriture && (
                <button className="btn" onClick={() => setEnModification({})}>
                    Ajouter
                </button>
            )}
            {enModification && (
                <Formulaire
                    key={enModification[onglet.id] || "nouveau"}
                    onglet={onglet}
                    listes={{ categories: categories.donnees, zones: zones.donnees }}
                    depart={enModification}
                    fermer={() => setEnModification(null)}
                    recharger={recharger}
                />
            )}
            <Message erreur={erreur || resultat.erreur} message={resultat.message} />
            <div className="tablebox">
                {lignes.length ? (
                    <table>
                        <thead>
                            <tr>
                                {colonnes.map(k => (
                                    <th key={k}>{TITRES[k] || k}</th>
                                ))}
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {lignes.map(ligne => (
                                <tr key={ligne[onglet.id]}>
                                    {colonnes.map(k => (
                                        <td key={k}>{afficherValeur(k, ligne[k])}</td>
                                    ))}
                                    <td>
                                        <div className="admin-row-actions">
                                            {onglet.modifiable && (
                                                <button
                                                    className="outline"
                                                    onClick={() => setEnModification(ligne)}
                                                >
                                                    Modifier
                                                </button>
                                            )}
                                            {onglet.retirer && (
                                                <button
                                                    className="outline"
                                                    onClick={() =>
                                                        lancer(
                                                            {
                                                                confirmer: true,
                                                                lancer: x =>
                                                                    api(
                                                                        `${onglet.ecriture}/${x[onglet.id]}`,
                                                                        "DELETE"
                                                                    )
                                                            },
                                                            ligne
                                                        )
                                                    }
                                                >
                                                    {onglet.retirer}
                                                </button>
                                            )}
                                            {(onglet.actions || [])
                                                .filter(a => a.si(ligne))
                                                .map(a => (
                                                    <button
                                                        key={a.libelle}
                                                        className="outline"
                                                        onClick={() => lancer(a, ligne)}
                                                    >
                                                        {a.libelle}
                                                    </button>
                                                ))}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <p className="hint pad">Aucun enregistrement.</p>
                )}
            </div>
        </>
    );
}

// ---------- Onglet Société (Charlotte) : informations affichées sur la page Confidentialité ----------
const CHAMPS_SOCIETE = [
    champ("nomSociete", "Nom de la société"),
    champ("formeJuridique", "Forme juridique", {
        choix: [
            { value: "", label: "Choisir" },
            { value: "SARL", label: "Société à responsabilité limitée" },
            { value: "SARL AU", label: "SARL à associé unique" },
            { value: "SA", label: "Société anonyme" }
        ]
    }),
    champ("capital", "Capital (dirhams, nombre entier)", { type: "number" }),
    champ("villeRegistre", "Ville du registre du commerce"),
    champ("numeroRegistre", "Numéro du registre du commerce"),
    champ("identifiantCommun", "Identifiant commun de l’entreprise (15 chiffres)", { maxLength: 15 }),
    champ("adresse", "Adresse complète du siège"),
    champ("numeroDeclaration", "Numéro de déclaration à la Commission nationale"),
    champ("prestatairePaiement", "Prestataire de paiement"),
    champ("hebergeur", "Hébergeur"),
    champ("hebergeurHorsMaroc", "Hébergeur hors du Maroc", { choix: [...ouiNon].reverse() }),
    champ("outilEmail", "Outil d’envoi d’e-mails"),
    champ("emailContact", "E-mail de contact (données personnelles)", { type: "email" }),
    champ("delaiReponseJours", "Délai de réponse aux demandes de droits (jours)", { type: "number" }),
    champ("dateMiseAJour", "Date de mise à jour", { type: "date" }),
    champ("conservationCompteAns", "Conservation du compte client (années)", { type: "number" }),
    champ("conservationComptableAns", "Conservation des pièces comptables (années)", { type: "number" }),
    champ("conservationAssistanceAns", "Conservation des demandes d’assistance (années)", { type: "number" }),
    champ("conservationProspectionAns", "Conservation des données de prospection (années)", {
        type: "number"
    }),
    champ("dureeCookiesMois", "Durée de vie des cookies (mois, 13 au maximum)", { type: "number" })
];
const NOMBRES_SOCIETE = [
    "capital",
    "delaiReponseJours",
    "conservationCompteAns",
    "conservationComptableAns",
    "conservationAssistanceAns",
    "conservationProspectionAns",
    "dureeCookiesMois",
    "hebergeurHorsMaroc"
];

function Societe() {
    const { donnees, erreur } = useDonnees("/societe");
    if (erreur) return <Message erreur={erreur} />;
    if (!donnees) return <p>Chargement…</p>;
    return <FormulaireSociete societe={donnees} />;
}

function FormulaireSociete({ societe }) {
    const formulaire = useFormulaire(
        Object.fromEntries(
            CHAMPS_SOCIETE.map(c => [
                c.nom,
                societe[c.nom] === null || societe[c.nom] === undefined
                    ? ""
                    : String(societe[c.nom]).slice(0, c.type === "date" ? 10 : undefined)
            ])
        )
    );
    const [confirmation, setConfirmation] = useState("");
    const enregistrer = formulaire.soumettre(null, async v => {
        const donnees = { ...v };
        for (const k of NOMBRES_SOCIETE) donnees[k] = donnees[k] === "" ? null : Number(donnees[k]);
        setConfirmation((await api("/administration/societe", "PUT", donnees)).message);
    });
    return (
        <form className="panel" onSubmit={enregistrer} noValidate>
            <p className="hint">
                Chaque information doit venir d’un document officiel et être validée par le gérant (RG11).
            </p>
            <div className="grid2">
                {CHAMPS_SOCIETE.map(c => (
                    <Champ key={c.nom} formulaire={formulaire} {...c} />
                ))}
            </div>
            <Message erreur={formulaire.erreurGenerale} message={confirmation} />
            <button className="btn" disabled={formulaire.envoiEnCours}>
                Enregistrer
            </button>
        </form>
    );
}

export default function Administration() {
    const [cle, setCle] = useState("caravanes");
    return (
        <main className="admin-shell">
            <aside className="admin-sidebar">
                <strong>Administration</strong>
                {Object.entries(ONGLETS).map(([k, o]) => (
                    <button key={k} className={cle === k ? "selected" : ""} onClick={() => setCle(k)}>
                        {o.titre}
                    </button>
                ))}
            </aside>
            <section className="admin-work">
                <h1>{ONGLETS[cle].titre}</h1>
                {cle === "societe" ? <Societe /> : <Liste key={cle} cle={cle} />}
            </section>
        </main>
    );
}

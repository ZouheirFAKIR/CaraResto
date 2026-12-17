// Scénario de test de l'API Cara'Resto : parcours complet d'un client et de l'administrateur.
// Prérequis : base créée avec cararesto.sql + donnees-de-test.sql, puis serveur lancé (npm run dev).
// Lancer : npm run scenario (le scénario peut être relancé plusieurs fois)
// Chaque ligne affiche OK ou ÉCHEC avec la règle vérifiée.

const API = process.env.API_URL || "http://localhost:5000/api";
let echecs = 0;

async function appel(chemin, methode = "GET", corps, jeton) {
    const reponse = await fetch(API + chemin, {
        method: methode,
        headers: {
            "Content-Type": "application/json",
            ...(jeton ? { Authorization: "Bearer " + jeton } : {})
        },
        body: corps === undefined ? undefined : JSON.stringify(corps)
    });
    let donnees = {};
    try {
        donnees = await reponse.json();
    } catch {
        /* réponse vide */
    }
    return { statut: reponse.status, donnees };
}

function verifier(nom, condition, detail = "") {
    if (!condition) echecs++;
    console.log(`${condition ? "OK    " : "ÉCHEC "} ${nom}${!condition && detail ? "  -> " + detail : ""}`);
}

// Date au format AAAA-MM-JJ, dans "n" jours
function dans(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
}

async function main() {
    const unique = Date.now();
    const email = `test${unique}@exemple.ma`;

    console.log("\n--- Comptes et connexion (Aboubakar) ---");
    let r = await appel("/auth/inscription", "POST", {
        nom: "Alaoui",
        prenom: "Sara",
        telephone: "0612345678",
        profil: "individuel",
        email,
        motDePasse: "faible",
        acceptation: true
    });
    verifier("Mot de passe trop faible refusé", r.statut === 400, JSON.stringify(r.donnees));
    r = await appel("/auth/inscription", "POST", {
        nom: "Alaoui",
        prenom: "Sara",
        telephone: "0612345678",
        profil: "individuel",
        email,
        motDePasse: "Motdepasse@1",
        acceptation: true
    });
    verifier("Création de compte", r.statut === 201 && r.donnees.jeton, JSON.stringify(r.donnees));
    r = await appel("/auth/inscription", "POST", {
        nom: "Alaoui",
        prenom: "Sara",
        telephone: "0612345678",
        profil: "individuel",
        email,
        motDePasse: "Motdepasse@1",
        acceptation: true
    });
    verifier("Adresse e-mail déjà utilisée refusée", r.statut === 409, JSON.stringify(r.donnees));
    r = await appel("/auth/connexion", "POST", { email, motDePasse: "Mauvais@1" });
    verifier("« Identifiants incorrects »", r.statut === 401, JSON.stringify(r.donnees));
    r = await appel("/auth/connexion", "POST", { email, motDePasse: "Motdepasse@1", resterConnecte: false });
    verifier("Connexion", r.statut === 200 && r.donnees.jeton, JSON.stringify(r.donnees));
    const client = r.donnees.jeton;
    r = await appel("/auth/moi", "GET", undefined, client);
    verifier(
        "Le serveur sait qui est connecté",
        r.statut === 200 && r.donnees.email === email,
        JSON.stringify(r.donnees)
    );
    r = await appel("/auth/mot-de-passe-oublie", "POST", { email, confirmationEmail: email });
    verifier(
        "Mot de passe oublié : même message dans tous les cas",
        r.statut === 200,
        JSON.stringify(r.donnees)
    );

    console.log("\n--- Catalogue (Khadija) ---");
    r = await appel("/caravanes");
    verifier(
        "Catalogue : 3 caravanes disponibles",
        r.statut === 200 && r.donnees.length === 3,
        r.donnees.length
    );
    r = await appel("/caravanes?taille=S");
    verifier("Filtre par taille S", r.statut === 200 && r.donnees.every(c => c.taille === "S"));
    r = await appel("/caravanes?date=2020-01-01");
    verifier("Date passée refusée", r.statut === 400);
    r = await appel("/categories");
    verifier("Catégories", r.statut === 200 && r.donnees.length === 5);
    r = await appel("/zones");
    verifier("Zones", r.statut === 200 && r.donnees.length >= 1);

    console.log("\n--- Réservation et paiement (Khadija, Fati) ---");
    const debut = dans(20),
        fin = dans(22); // 3 jours, plus de 7 jours avant : paiement en plusieurs fois possible
    r = await appel(`/reservations/disponibilite?idCaravane=1&dateDebut=${debut}&dateFin=${fin}`);
    verifier("Disponibilité", r.statut === 200 && r.donnees.disponible === true, JSON.stringify(r.donnees));
    r = await appel("/codes-promo/verifier/FAUX");
    verifier("Code promo invalide : « Ce code n’est pas valide. »", r.statut === 404);
    r = await appel("/options");
    verifier("Options proposées", r.statut === 200 && r.donnees.length === 3);
    const idOption = r.donnees[0].idOption,
        prixOption = Number(r.donnees[0].prix);
    r = await appel("/reservations/devis", "POST", {
        idCaravane: 1,
        dateDebut: debut,
        dateFin: fin,
        options: [idOption],
        codePromo: "BIENVENUE10"
    });
    const attendu = Math.round((3 * 350 + prixOption) * 0.9 * 100) / 100;
    verifier(
        `Total = (3 jours x 350) + option - 10 % = ${attendu}`,
        r.donnees.total === attendu,
        JSON.stringify(r.donnees)
    );
    const reservation = {
        idCaravane: 1,
        dateDebut: debut,
        dateFin: fin,
        typeActivite: "Snack",
        idZone: 1,
        options: [idOption],
        prenom: "Sara",
        nom: "Alaoui",
        email,
        telephone: "0612345678",
        codePromo: "BIENVENUE10",
        conditionsAcceptees: true
    };
    r = await appel("/reservations", "POST", { ...reservation, conditionsAcceptees: false }, client);
    verifier(
        "« Vous devez accepter les conditions de location. »",
        r.statut === 400,
        JSON.stringify(r.donnees)
    );
    r = await appel("/reservations", "POST", reservation);
    verifier("Réserver sans être connecté : refusé", r.statut === 401);
    r = await appel("/reservations", "POST", reservation, client);
    verifier(
        "Réservation créée (en attente, caravane bloquée 30 minutes)",
        r.statut === 201,
        JSON.stringify(r.donnees)
    );
    const idReservation = r.donnees.idReservation;
    r = await appel(`/reservations/disponibilite?idCaravane=1&dateDebut=${debut}&dateFin=${fin}`);
    verifier(
        "Caravane bloquée pendant le paiement",
        r.donnees.disponible === false,
        JSON.stringify(r.donnees)
    );
    r = await appel(
        "/paiements",
        "POST",
        { idReservation, nbEcheances: 3, conditionsAcceptees: true },
        client
    );
    verifier(
        "Paiement simulé en 3 fois",
        r.statut === 201 && r.donnees.echeancier.length === 3,
        JSON.stringify(r.donnees)
    );
    r = await appel("/paiements/mes-paiements", "GET", undefined, client);
    const aPayer = r.donnees.find(e => e.statutEcheance === "en_attente");
    verifier(
        "Mes échéances : 2 restent à payer",
        r.donnees.filter(e => e.statutEcheance === "en_attente").length === 2
    );
    r = await appel("/paiements/echeances/" + aPayer.idEcheance, "POST", undefined, client);
    verifier("Payer une échéance restante", r.statut === 200, JSON.stringify(r.donnees));

    // Réservation proche : paiement en une seule fois obligatoire
    const proche = {
        ...reservation,
        idCaravane: 2,
        dateDebut: dans(2),
        dateFin: dans(3),
        options: [],
        codePromo: undefined
    };
    r = await appel("/reservations", "POST", proche, client);
    const idProche = r.donnees.idReservation;
    r = await appel(
        "/paiements",
        "POST",
        { idReservation: idProche, nbEcheances: 2, conditionsAcceptees: true },
        client
    );
    verifier(
        "Moins de 7 jours : paiement en plusieurs fois refusé",
        r.statut === 400,
        JSON.stringify(r.donnees)
    );
    r = await appel(
        "/paiements",
        "POST",
        { idReservation: idProche, nbEcheances: 1, conditionsAcceptees: true },
        client
    );
    verifier("Moins de 7 jours : paiement en 1 fois accepté", r.statut === 201, JSON.stringify(r.donnees));

    console.log("\n--- Modification (Zouheir) ---");
    r = await appel(
        `/reservations/${idReservation}/modification/apercu`,
        "POST",
        { dateDebut: debut, dateFin: dans(23) },
        client
    );
    verifier(
        "Aperçu : ancien prix / nouveau prix",
        r.statut === 200 && r.donnees.nouveauPrix > r.donnees.ancienPrix,
        JSON.stringify(r.donnees)
    );
    r = await appel(`/reservations/${idReservation}`, "PUT", { dateDebut: debut, dateFin: dans(23) }, client);
    verifier(
        "Modification confirmée (supplément payé)",
        r.statut === 200 && r.donnees.difference > 0,
        JSON.stringify(r.donnees)
    );
    r = await appel(`/reservations/${idProche}`, "PUT", { dateDebut: dans(2), dateFin: dans(4) }, client);
    verifier(
        "Moins de 48 heures avant le début : modification refusée",
        r.statut >= 400,
        JSON.stringify(r.donnees)
    );

    console.log("\n--- Annulation et remboursement (Aboubakar) ---");
    r = await appel(`/reservations/${idReservation}/annulation`, "POST", undefined, client);
    verifier("Annulation dans les 24 heures", r.statut === 200, JSON.stringify(r.donnees));
    r = await appel("/reservations/mes-reservations", "GET", undefined, client);
    verifier(
        "Statut « annulee » dans Mes réservations",
        r.donnees.find(x => x.idReservation === idReservation)?.statut === "annulee"
    );
    // On annule aussi la deuxième réservation, pour pouvoir relancer le scénario
    await appel(`/reservations/${idProche}/annulation`, "POST", undefined, client);

    console.log("\n--- Support et assistance (Zakaria), Contact (Ornella) ---");
    r = await appel(
        "/assistance",
        "POST",
        {
            nomComplet: "Sara Alaoui",
            email,
            sujet: "Panne ou problème technique",
            message: "Le frigo ne marche plus",
            consentement: true
        },
        client
    );
    verifier("Demande d'assistance enregistrée", r.statut === 201, JSON.stringify(r.donnees));
    r = await appel("/assistance", "POST", {
        nomComplet: "Sara Alaoui",
        email: "pas-un-email",
        sujet: "Autre",
        message: "x",
        consentement: true
    });
    verifier("E-mail invalide refusé", r.statut === 400);
    r = await appel("/contact", "POST", {
        nomComplet: "Sara Alaoui",
        email,
        sujet: "projet",
        message: "Bonjour",
        acceptation: true
    });
    verifier("Message de contact envoyé", r.statut === 201, JSON.stringify(r.donnees));

    console.log("\n--- Back office (administrateur) ---");
    r = await appel("/administration/comptes", "GET", undefined, client);
    verifier("Client : « Accès refusé : droits d’administration requis »", r.statut === 403);
    r = await appel("/auth/connexion", "POST", { email: "admin@cararesto.ma", motDePasse: "Admin@2026" });
    verifier("Connexion administrateur", r.statut === 200, JSON.stringify(r.donnees));
    const admin = r.donnees.jeton;
    r = await appel("/caravanes/administration", "GET", undefined, admin);
    verifier("Liste de toutes les caravanes", r.statut === 200 && r.donnees.length === 3);
    r = await appel("/administration/connexions", "GET", undefined, admin);
    verifier("Suivi des connexions", r.statut === 200 && r.donnees.length > 0);
    r = await appel("/administration/reinitialisations", "GET", undefined, admin);
    verifier("Demandes de réinitialisation", r.statut === 200 && r.donnees.length > 0);
    r = await appel("/assistance", "GET", undefined, admin);
    verifier("Demandes d'assistance", r.statut === 200 && r.donnees.length > 0);
    r = await appel("/paiements/remboursements", "GET", undefined, admin);
    const aRembourser = r.donnees.find(
        p => p.idReservation === idReservation && p.statut === "remboursement_demande"
    );
    verifier("Remboursement à valider", Boolean(aRembourser), JSON.stringify(r.donnees));
    if (aRembourser) {
        r = await appel(`/paiements/${aRembourser.idPaiement}/remboursement`, "PATCH", undefined, admin);
        verifier("Remboursement validé", r.statut === 200, JSON.stringify(r.donnees));
    }
    r = await appel("/societe");
    verifier("Informations de la société (page Confidentialité)", r.statut === 200);

    console.log("\n--- Déconnexion (Ornella) ---");
    r = await appel("/auth/deconnexion", "POST", undefined, client);
    verifier("Déconnexion", r.statut === 200);
    r = await appel("/auth/moi", "GET", undefined, client);
    verifier("Après déconnexion, le jeton ne marche plus", r.statut === 401);

    console.log(echecs ? `\n${echecs} test(s) en échec.` : "\nTous les tests sont réussis.");
    process.exit(echecs ? 1 : 0);
}

main().catch(e => {
    console.error("Le scénario s'est arrêté :", e.message, "\nLe serveur est-il lancé (npm run dev) ?");
    process.exit(1);
});

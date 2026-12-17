// Appel à l'API du serveur. Toutes les pages passent par cette fonction.
// En cas d'erreur, l'objet Error porte le champ concerné (err.champ)
// pour afficher le message sous ce champ.
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Jeton de connexion gardé dans le navigateur
export function lireJeton() {
    return localStorage.getItem("jeton") || sessionStorage.getItem("jeton");
}

// Exemple : await api("/reservations", "POST", { idCaravane: 1, ... })
export async function api(chemin, methode = "GET", corps) {
    const jeton = lireJeton();
    let reponse;
    try {
        reponse = await fetch(API_URL + chemin, {
            method: methode,
            headers: {
                "Content-Type": "application/json",
                ...(jeton ? { Authorization: `Bearer ${jeton}` } : {})
            },
            ...(corps !== undefined ? { body: JSON.stringify(corps) } : {})
        });
    } catch {
        // Serveur injoignable
        throw Object.assign(new Error("Un problème est survenu. Réessayez."), { status: 0 });
    }
    let donnees = {};
    try {
        donnees = await reponse.json();
    } catch {
        /* réponse vide */
    }
    if (!reponse.ok) {
        throw Object.assign(new Error(donnees.message || "Un problème est survenu. Réessayez."), {
            status: reponse.status,
            champ: donnees.champ
        });
    }
    return donnees;
}

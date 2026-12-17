require("dotenv").config();

const app = require("./app");
const db = require("./config/db");
const { appliquerConservation } = require("./services/conservation");

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        await db.query("SELECT 1");
        console.log("Connexion MySQL réussie");

        app.listen(PORT, () => {
            console.log(`Serveur démarré sur le port ${PORT}`);
            // Durees de conservation : au demarrage puis une fois par jour
            appliquerConservation();
            setInterval(appliquerConservation, 24 * 60 * 60 * 1000).unref();
        });
    } catch (error) {
        console.error("Erreur MySQL :", error.message);
        process.exit(1);
    }
}

startServer();

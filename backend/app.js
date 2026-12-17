// Application Express : reçoit les demandes des pages et les confie à la bonne route.
// Chemin d'une demande : page React -> api.js -> app.js -> routes -> contrôleur -> base MySQL
const express = require("express");
const cors = require("cors");

const app = express();

// Seul le frontend a le droit d'appeler l'API : l'adresse de FRONTEND_URL,
// et en développement toute page ouverte sur cet ordinateur (localhost ou 127.0.0.1, quel que soit le port)
app.use(cors({ origin: [process.env.FRONTEND_URL || "http://localhost:5173", /^http:\/\/(localhost|127\.0\.0\.1):\d+$/] }));
app.set("trust proxy", 1);
// Les données envoyées par les pages arrivent en JSON
app.use(express.json({ limit: "100kb" }));

// Vérifier que le serveur fonctionne (utilisé par l'état des services de la page Support)
app.get("/api", (req, res) => res.json({ message: "API Cara'Resto en ligne" }));

// Une adresse = un fichier de routes
app.use("/api/auth", require("./routes/authRoutes")); // Aboubakar (+ déconnexion : Ornella)
app.use("/api/caravanes", require("./routes/caravaneRoutes")); // Khadija
app.use("/api/categories", require("./routes/categorieRoutes")); // Khadija
app.use("/api/zones", require("./routes/zoneRoutes")); // Khadija
app.use("/api/reservations", require("./routes/reservationRoutes")); // Khadija, Zouheir, Aboubakar
app.use("/api/paiements", require("./routes/paiementRoutes")); // Fati
app.use("/api/codes-promo", require("./routes/promoRoutes")); // Fati
app.use("/api/options", require("./routes/optionRoutes")); // Fati
app.use("/api/assistance", require("./routes/assistanceRoutes")); // Zakaria
app.use("/api/contact", require("./routes/contactRoutes")); // Ornella
app.use("/api/administration", require("./routes/administrationRoutes")); // back office
app.get("/api/societe", require("./controllers/societeController").lirePublic); // Charlotte

module.exports = app;

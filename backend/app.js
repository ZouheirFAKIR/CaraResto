const express = require("express");
const cors = require("cors");

const caravaneRoutes = require("./routes/caravaneRoutes");
const categorieRoutes = require("./routes/categorieRoutes");
const zoneRoutes = require("./routes/zoneRoutes");
const authRoutes = require("./routes/authRoutes");
const tarifRoutes = require("./routes/tarifRoutes");
const equipementRoutes = require("./routes/equipementRoutes");
const reservationRoutes = require("./routes/reservationRoutes");


const app = express();

app.use(cors({origin:process.env.FRONTEND_URL || "http://localhost:5173"}));
app.use(express.json());

app.get("/api", (req, res) => {
    res.json({
        message: "Bienvenue sur CaraResto API"
    });
});

app.use("/api/caravanes", caravaneRoutes);
app.use("/api/categories", categorieRoutes);
app.use("/api/zones", zoneRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/tarifs", tarifRoutes);
app.use("/api/equipements", equipementRoutes);
app.use("/api/reservations", reservationRoutes);

app.use("/api/paiements", require("./routes/paiementRoutes"));
app.use("/api/assistance", require("./routes/assistanceRoutes"));
app.use("/api/promos", require("./routes/promoRoutes"));
app.use("/api/sponsors", require("./routes/sponsorRoutes"));
module.exports = app;

jest.mock("../config/db", () => ({ query: jest.fn() }));
const express = require("express");
const request = require("supertest");
const { verifierConnexion, verifierRole } = require("../middleware/authMiddleware");
const app = express();
app.get("/private", verifierConnexion, (req, res) => res.sendStatus(200));
app.get(
    "/admin",
    (req, res, next) => {
        req.user = { role: "client" };
        next();
    },
    verifierRole("administrateur"),
    (req, res) => res.sendStatus(200)
);
test("sans token", async () => expect((await request(app).get("/private")).status).toBe(401));
test("client interdit", async () => expect((await request(app).get("/admin")).status).toBe(403));

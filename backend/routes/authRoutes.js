const express = require("express");
const router = express.Router();

const {
    register,
    login,
    getProfile,
    logout
} = require("../controllers/authController");

const {
    authenticate
} = require("../middleware/authMiddleware");

// Routes publiques
router.post("/register", register);
router.post("/login", login);

// Routes protegees
router.get("/profile", authenticate, getProfile);
router.post("/logout", authenticate, logout);

const {oublier,reset}=require('../controllers/resetController');
router.post('/forgot-password',oublier);
router.post('/reset-password',reset);
module.exports = router;

const express = require("express");
const router = express.Router();

const {
    getAllZones
} = require("../controllers/zoneController");

router.get("/", getAllZones);

module.exports = router;

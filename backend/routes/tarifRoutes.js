const express = require("express");
const router = express.Router();

const {
    getAllTarifs,
    createTarif,
    updateTarif,
    deleteTarif
} = require("../controllers/tarifController");

const {
    authenticate,
    authorize
} = require("../middleware/authMiddleware");

router.get("/", getAllTarifs);

router.post("/",
    authenticate,
    authorize("administrateur"),
    createTarif
);

router.put("/:id",
    authenticate,
    authorize("administrateur"),
    updateTarif
);

router.delete("/:id",
    authenticate,
    authorize("administrateur"),
    deleteTarif
);

module.exports = router;

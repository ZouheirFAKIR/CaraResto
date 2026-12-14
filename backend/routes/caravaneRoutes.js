const express = require("express");
const router = express.Router();

const {
    getAllCaravanes,
    getCaravaneById,
    getEquipementsByCaravane,
    createCaravane,
    updateCaravane,
    deleteCaravane,
    assignEquipement,
    removeEquipement
} = require("../controllers/caravaneController");

const {
    authenticate,
    authorize
} = require("../middleware/authMiddleware");

// Routes publiques
router.get("/", getAllCaravanes);
router.get("/:id", getCaravaneById);
router.get("/:id/equipements", getEquipementsByCaravane);

// Routes administrateur
router.post("/",
    authenticate,
    authorize("administrateur"),
    createCaravane
);

router.put("/:id",
    authenticate,
    authorize("administrateur"),
    updateCaravane
);

router.delete("/:id",
    authenticate,
    authorize("administrateur"),
    deleteCaravane
);

router.post("/:id/equipements",
    authenticate,
    authorize("administrateur"),
    assignEquipement
);

router.delete("/:id/equipements/:idEquipement",
    authenticate,
    authorize("administrateur"),
    removeEquipement
);

module.exports = router;

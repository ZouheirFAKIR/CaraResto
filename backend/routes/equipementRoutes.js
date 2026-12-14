const express = require("express");
const router = express.Router();

const {
    getAllEquipements,
    createEquipement,
    updateEquipement,
    deleteEquipement
} = require("../controllers/equipementController");

const {
    authenticate,
    authorize
} = require("../middleware/authMiddleware");

router.get("/", getAllEquipements);

router.post("/",
    authenticate,
    authorize("administrateur"),
    createEquipement
);

router.put("/:id",
    authenticate,
    authorize("administrateur"),
    updateEquipement
);

router.delete("/:id",
    authenticate,
    authorize("administrateur"),
    deleteEquipement
);

module.exports = router;

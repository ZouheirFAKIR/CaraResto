const express = require("express");
const router = express.Router();

const {
    updateReservation,cancelReservation,checkDisponibilite,
    createReservation,
    getMesReservations,
    getAllReservations
} = require("../controllers/reservationController");

const {
    authenticate,
    authorize
} = require("../middleware/authMiddleware");

router.get("/disponibilite", checkDisponibilite);

router.post("/",
    authenticate,
    authorize("client"),
    createReservation
);

router.get("/mes-reservations",
    authenticate,
    authorize("client"),
    getMesReservations
);

router.get("/",
    authenticate,
    authorize("administrateur"),
    getAllReservations
);

router.put('/:id',authenticate,authorize('client'),updateReservation);
router.patch('/:id/annuler',authenticate,authorize('client'),cancelReservation);
module.exports = router;

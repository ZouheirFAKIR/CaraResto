const router = require('express').Router();
const c = require('../controllers/paiementController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
router.post('/', authenticate, authorize('client'), c.payer);
router.post('/echeances/:id', authenticate, authorize('client'), c.payerEcheance);
router.get('/mes-paiements', authenticate, authorize('client'), c.mesPaiements);
router.patch('/:id/rembourser', authenticate, authorize('administrateur'), c.rembourser);
module.exports = router;

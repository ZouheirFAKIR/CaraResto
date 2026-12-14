const router = require('express').Router();
const c = require('../controllers/assistanceController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
router.post('/', authenticate, authorize('client'), c.creer);
router.get('/', authenticate, authorize('client', 'administrateur', 'technicien'), c.liste);
router.patch('/:id/affecter', authenticate, authorize('administrateur'), c.affecter);
router.patch('/:id/cloturer', authenticate, authorize('administrateur', 'technicien'), c.cloturer);
module.exports = router;

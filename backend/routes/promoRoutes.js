const router = require('express').Router();
const c = require('../controllers/promoController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
router.get('/verifier/:code', c.verifier);
router.get('/', authenticate, authorize('administrateur'), c.liste);
router.post('/', authenticate, authorize('administrateur'), c.creer);
router.delete('/:id', authenticate, authorize('administrateur'), c.desactiver);
module.exports = router;

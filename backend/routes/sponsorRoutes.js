const router = require('express').Router();
const c = require('../controllers/sponsorController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
router.get('/', authenticate, authorize('administrateur'), c.liste);
router.post('/', authenticate, authorize('administrateur'), c.creer);
router.get('/commissions', authenticate, authorize('administrateur'), c.commissions);
module.exports = router;

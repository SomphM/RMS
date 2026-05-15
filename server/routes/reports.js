const router = require('express').Router();
const auth   = require('../middleware/auth');
const perm   = require('../middleware/perm');
const ctrl   = require('../controllers/reportsController');

router.use(auth);

router.get('/sim-by-location',  perm('reports','view'), ctrl.simByLocation);
router.get('/movement-history', perm('reports','view'), ctrl.movementHistory);
router.get('/sale-performance', perm('reports','view'), ctrl.salePerformance);

module.exports = router;

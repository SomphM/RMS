const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const ctrl = require('../controllers/dashboardController');

router.use(authMiddleware);

router.get('/admin-stats',       ctrl.adminStats);
router.get('/my-stats',          ctrl.myStats);
router.get('/dept-chart',        ctrl.deptChart);
router.get('/movement-chart',    ctrl.movementChart);
router.get('/recent-movements',  ctrl.recentMovements);

module.exports = router;

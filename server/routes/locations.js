const router = require('express').Router();
const auth   = require('../middleware/auth');
const perm   = require('../middleware/perm');
const ctrl   = require('../controllers/locationsController');

router.use(auth);

router.get('/',              perm('locations','view'), ctrl.getLocations);
router.get('/departments',   perm('locations','view'), ctrl.getDepartments);
router.get('/provinces',     perm('locations','view'), ctrl.getProvinces);
router.get('/:id',           perm('locations','view'), ctrl.getLocation);
router.put('/:id',           perm('locations','upload'), ctrl.updateLocation);

module.exports = router;

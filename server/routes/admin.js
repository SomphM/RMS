const router = require('express').Router();
const auth   = require('../middleware/auth');
const perm   = require('../middleware/perm');
const ctrl   = require('../controllers/adminController');

router.use(auth);

// Users
router.get('/users',                   perm('users','view'),   ctrl.getUsers);
router.post('/users',                  perm('users','upload'),   ctrl.createUser);
router.put('/users/:id',               perm('users','upload'),   ctrl.updateUser);
router.post('/users/:id/reset-password', perm('users','upload'), ctrl.resetPassword);

// Permissions
router.get('/permissions',             perm('permissions','view'), ctrl.getPermissions);
router.put('/permissions',             perm('permissions','approve'), ctrl.updatePermissions);

module.exports = router;

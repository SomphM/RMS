const express = require('express');
const multer  = require('multer');
const router  = express.Router();
const auth    = require('../middleware/auth');
const perm    = require('../middleware/perm');
const ctrl    = require('../controllers/movementController');

const XLSX_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 10 * 1024 * 1024 },  // 10 MB
  fileFilter: (_req, file, cb) => {
    const extOk  = file.originalname.toLowerCase().endsWith('.xlsx');
    const mimeOk = XLSX_MIMES.has(file.mimetype);
    if (extOk && mimeOk) return cb(null, true);
    cb(new Error('Only .xlsx files are accepted'), false);
  },
});

// Surfaces multer errors as JSON instead of Express HTML
const xlsxUpload = (req, res, next) =>
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    next();
  });

router.use(auth);

router.post('/upload',           perm('movement','upload'),  xlsxUpload, ctrl.upload);
router.post('/confirm/:batchID', perm('movement','approve'),             ctrl.confirmBatch);
router.post('/cancel/:batchID',  perm('movement','upload'),              ctrl.cancelBatch);
router.get('/batches',           perm('movement','view'),                ctrl.getBatches);
router.get('/history/:msisdn',   perm('movement','view'),                ctrl.getMsisdnHistory);

module.exports = router;

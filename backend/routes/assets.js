// ============================================================
// routes/assets.js
// ============================================================
const express = require('express');
const router = express.Router();
const assetController = require('../controllers/assetController');

router.get('/assets', assetController.getAssets);
router.get('/assets/:id', assetController.getAssetById);
router.post('/assets', assetController.createAsset);
router.put('/assets/:id', assetController.updateAsset);
router.delete('/assets/:id', assetController.deleteAsset);

router.get('/categories', assetController.getCategories);
router.get('/statuses', assetController.getStatuses);
router.get('/departments', assetController.getDepartments);

module.exports = router;

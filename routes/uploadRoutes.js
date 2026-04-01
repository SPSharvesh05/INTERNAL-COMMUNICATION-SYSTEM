const express = require('express');
const router = express.Router();
const { uploadFile, uploadHandler } = require('../controllers/uploadController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, uploadFile, uploadHandler);

module.exports = router;

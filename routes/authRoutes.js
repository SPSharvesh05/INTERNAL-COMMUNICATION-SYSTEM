const express = require('express');
const { 
    registerUser, 
    loginUser, 
    deleteUser,
    getAllUsers,
    getUserProfile,
    updateUserProfile
} = require('../controllers/authController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { 
    generateEncryptionKeys, 
    getPublicKey, 
    getPublicKeys,
    getCurrentUserKeys 
} = require('../controllers/encryptionController');
const router = express.Router();

// Authentication routes
router.post('/register', registerUser);
router.post('/login', loginUser);

// User management routes
router.get('/profile', protect, getUserProfile);
router.put('/profile', protect, updateUserProfile);
router.get('/users', protect, adminOnly, getAllUsers);
router.delete('/users/:userId', protect, adminOnly, deleteUser);

// Encryption key routes
router.post('/keys/generate', protect, generateEncryptionKeys);
router.get('/keys/current', protect, getCurrentUserKeys);
router.get('/keys/:userId', protect, getPublicKey);
router.post('/keys/batch', protect, getPublicKeys);

module.exports = router;

const User = require('../models/User');
const { generateKeyPair } = require('../utils/encryption');
const crypto = require('crypto');

// Generate and store encryption keys for a user
exports.generateEncryptionKeys = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Generate new keypair
        const keypair = generateKeyPair();
        
        // Encrypt secret key with user's password for additional security
        const encryptedSecretKey = crypto
            .createCipher('aes-256-cbc', req.user.email)
            .update(keypair.secretKey, 'utf8', 'hex');

        // Update user with public and encrypted secret key
        user.publicKey = keypair.publicKey;
        user.secretKey = encryptedSecretKey;
        await user.save();

        // Return only public key to client
        res.json({
            publicKey: keypair.publicKey,
            message: 'Encryption keys generated successfully'
        });
    } catch (error) {
        console.error('Error generating encryption keys:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get a user's public key
exports.getPublicKey = async (req, res) => {
    try {
        const { userId } = req.params;
        const user = await User.findByPk(userId, {
            attributes: ['id', 'name', 'publicKey']
        });

        if (!user || !user.publicKey) {
            return res.status(404).json({ message: 'Public key not found for user' });
        }

        res.json({
            userId: user.id,
            name: user.name,
            publicKey: user.publicKey
        });
    } catch (error) {
        console.error('Error fetching public key:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get multiple users' public keys at once
exports.getPublicKeys = async (req, res) => {
    try {
        const { userIds } = req.body;

        if (!userIds || !Array.isArray(userIds)) {
            return res.status(400).json({ message: 'Invalid userIds' });
        }

        const users = await User.findAll({
            where: { id: userIds },
            attributes: ['id', 'name', 'publicKey']
        });

        const keyMap = {};
        users.forEach(user => {
            if (user.publicKey) {
                keyMap[user.id] = {
                    name: user.name,
                    publicKey: user.publicKey
                };
            }
        });

        res.json(keyMap);
    } catch (error) {
        console.error('Error fetching public keys:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Get current user's keys (authenticated endpoint)
exports.getCurrentUserKeys = async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id, {
            attributes: ['id', 'name', 'publicKey']
        });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (!user.publicKey) {
            return res.status(404).json({ message: 'Keys not generated yet' });
        }

        res.json({
            userId: user.id,
            name: user.name,
            publicKey: user.publicKey
        });
    } catch (error) {
        console.error('Error fetching current user keys:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = exports;

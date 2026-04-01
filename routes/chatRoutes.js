const express = require('express');
const { getUsers, getMessages, getChannels, createChannel, deleteChannel, deleteMessage, clearDMConversation } = require('../controllers/chatController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/users', protect, getUsers);
router.get('/messages', protect, getMessages);
router.get('/channels', protect, getChannels);
router.post('/channels', protect, createChannel);
router.delete('/channels/:channelId', protect, deleteChannel);
router.delete('/message/:messageId', protect, deleteMessage);
router.delete('/messages/dm/:userId', protect, clearDMConversation);

module.exports = router;

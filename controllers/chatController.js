const { Op, fn, col, where } = require('sequelize');
const User = require('../models/User');
const Message = require('../models/Message');
const Channel = require('../models/Channel');
const { encryptMessage, decryptMessage } = require('../utils/encryption');

exports.getUsers = async (req, res) => {
    try {
        const users = await User.findAll({
            attributes: ['id', 'name', 'email', 'role', 'department', 'publicKey'],
            where: {
                id: { [Op.ne]: req.user.id }
            }
        });
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getMessages = async (req, res) => {
    const { receiverId, channelId } = req.query;
    const userId = req.user.id;

    try {
        let messages;
        if (channelId) {
            const channel = await Channel.findByPk(channelId);
            if (!channel) {
                return res.status(404).json({ message: 'Channel not found' });
            }

            if (req.user.role !== 'admin') {
                const userDeptLower = (req.user.department || '').trim().toLowerCase();
                const channelDeptLower = (channel.department || '').trim().toLowerCase();
                const isAllDept = channelDeptLower === 'all' || channelDeptLower === 'common';

                if (!isAllDept && (!userDeptLower || userDeptLower !== channelDeptLower)) {
                    return res.status(403).json({ message: 'Not authorized to view this channel' });
                }
            }

            messages = await Message.findAll({
                where: { channel_id: channelId, isDeleted: false },
                include: [{ model: User, as: 'sender', attributes: ['id', 'name'] }],
                order: [['timestamp', 'ASC']]
            });
        } else if (receiverId) {
            messages = await Message.findAll({
                where: {
                    [Op.or]: [
                        { sender_id: userId, receiver_id: receiverId },
                        { sender_id: receiverId, receiver_id: userId }
                    ],
                    isDeleted: false
                },
                include: [{ model: User, as: 'sender', attributes: ['id', 'name'] }],
                order: [['timestamp', 'ASC']]
            });
        } else {
            return res.status(400).json({ message: 'Missing receiverId or channelId' });
        }

        const standardMessages = messages.map(msg => {
            const m = msg.toJSON();
            return {
                ...m,
                senderId: m.sender_id,
                receiverId: m.receiver_id,
                channelId: m.channel_id,
                encrypted: m.encrypted || false
            };
        });

        res.json(standardMessages);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getChannels = async (req, res) => {
    try {
        const isAdmin = req.user?.role === 'admin';
        const userDeptLower = (req.user?.department || '').trim().toLowerCase();
        const commonLabels = ['all', 'common'];
        const deptExpr = fn('lower', fn('trim', col('department')));

        const findOptions = {};
        if (!isAdmin) {
            if (!userDeptLower) {
                findOptions.where = {
                    [Op.or]: commonLabels.map((label) => where(deptExpr, label))
                };
            } else {
                findOptions.where = {
                    [Op.or]: [
                        where(deptExpr, userDeptLower),
                        ...commonLabels.map((label) => where(deptExpr, label))
                    ]
                };
            }
        }

        const channels = await Channel.findAll(findOptions);
        res.json(channels);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.createChannel = async (req, res) => {
    try {
        const { name, department } = req.body;
        const userId = req.user.id;

        // Validate input
        if (!name || name.trim() === '') {
            return res.status(400).json({ message: 'Channel name is required' });
        }
        if (!department || department.trim() === '') {
            return res.status(400).json({ message: 'Department is required' });
        }
        const normalizedDepartment = department.trim();
        const normalizedLower = normalizedDepartment.toLowerCase();
        const storedDepartment = (normalizedLower === 'all' || normalizedLower === 'common') ? 'All' : normalizedDepartment;

        // Check if channel already exists (case-insensitive)
        const existingChannel = await Channel.findOne({
            where: { name: name.trim() }
        });

        if (existingChannel) {
            return res.status(400).json({ message: 'Channel with this name already exists' });
        }

        // Create new channel
        const channel = await Channel.create({
            name: name.trim(),
            department: storedDepartment,
            created_by: userId,
            isActive: true
        });

        res.status(201).json({
            channel_id: channel.channel_id,
            name: channel.name,
            department: channel.department,
            created_by: channel.created_by,
            message: 'Channel created successfully'
        });
    } catch (error) {
        console.error('Error creating channel:', error);
        res.status(500).json({ message: 'Server error creating channel', error: error.message });
    }
};

exports.deleteChannel = async (req, res) => {
    try {
        const { channelId } = req.params;
        const userId = req.user.id;

        console.log(`Attempting to delete channel ${channelId} by user ${userId}`);

        // Fetch channel from database
        const channel = await Channel.findByPk(channelId);

        if (!channel) {
            console.log(`Channel ${channelId} not found in database`);
            return res.status(404).json({ message: 'Channel not found in database' });
        }

        // Check if user is admin or the creator of the channel
        if (req.user.role !== 'admin' && channel.created_by !== userId) {
            return res.status(403).json({ message: 'Not authorized to delete this channel' });
        }

        console.log(`Deleting messages for channel ${channelId} from database`);
        // Delete all messages in the channel
        const deletedMessages = await Message.destroy({
            where: { channel_id: channelId }
        });

        console.log(`Deleting channel record ${channelId} from database`);
        // Delete the channel
        await channel.destroy();

        console.log(`Channel ${channelId} and ${deletedMessages} messages deleted successfully from database`);
        return res.json({
            message: 'Channel and associated messages deleted successfully',
            channelId,
            messagesDeleted: deletedMessages
        });
    } catch (error) {
        console.error('Delete channel error:', error);
        return res.status(500).json({
            message: 'Server error while deleting channel',
            error: error.message
        });
    }
};

exports.deleteMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;

        // Find the message
        const message = await Message.findByPk(messageId);

        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        // Check if user is the sender or admin
        if (message.sender_id !== userId && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to delete this message' });
        }

        // Soft delete by setting isDeleted to true
        await message.update({ isDeleted: true });

        // Emit socket event to notify clients
        const io = req.app.get('io');
        if (io) {
            io.emit('message_deleted', messageId);
        }

        res.json({ message: 'Message deleted successfully', messageId });
    } catch (error) {
        console.error('Delete message error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.clearDMConversation = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user.id;

        // Delete all messages between current user and the specified user
        const deletedCount = await Message.update(
            { isDeleted: true },
            {
                where: {
                    [Op.or]: [
                        { sender_id: currentUserId, receiver_id: userId },
                        { sender_id: userId, receiver_id: currentUserId }
                    ],
                    isDeleted: false
                }
            }
        );

        // Emit socket event to notify clients
        const io = req.app.get('io');
        if (io) {
            // Notify both users that the conversation was cleared
            io.emit('conversation_cleared', { user1: currentUserId, user2: userId });
        }

        res.json({ 
            message: 'DM conversation cleared successfully', 
            messagesDeleted: deletedCount[0] 
        });
    } catch (error) {
        console.error('Clear DM conversation error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

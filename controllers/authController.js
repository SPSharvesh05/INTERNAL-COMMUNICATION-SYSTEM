const User = require('../models/User');
const Message = require('../models/Message');
const jwt = require('jsonwebtoken');
const path = require('path');
const { backupSqliteDb } = require('../utils/backupDb');
const { archiveUser } = require('../utils/archiveDb');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

exports.registerUser = async (req, res) => {
    const { name, email, password, department, role } = req.body;

    // Validate input
    if (!name || !email || !password) {
        return res.status(400).json({ message: 'Please provide name, email and password' });
    }

    try {
        // Check if user already exists in database
        const userExists = await User.findOne({ 
            where: { email },
            attributes: ['id', 'email']
        });

        if (userExists) {
            return res.status(400).json({ message: 'User with this email already exists in the system' });
        }

        // Create new user in database with all details
        const user = await User.create({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password,
            department: department || null,
            role: role || 'user',
            isActive: true,
            lastLogin: new Date()
        });

        // Return response with stored user details
        return res.status(201).json({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            token: generateToken(user.id),
            message: 'User registered successfully'
        });
    } catch (error) {
        console.error('Registration error:', error);
        return res.status(500).json({ 
            message: 'Server error during registration', 
            error: error.message 
        });
    }
};

exports.loginUser = async (req, res) => {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
        return res.status(400).json({ message: 'Please provide email and password' });
    }

    try {
        // Fetch user from database
        const user = await User.findOne({ 
            where: { email: email.toLowerCase().trim() },
            attributes: ['id', 'name', 'email', 'password', 'role', 'department', 'isActive', 'lastLogin']
        });

        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // Check if account is active
        if (!user.isActive) {
            return res.status(403).json({ message: 'Your account has been deactivated' });
        }

        // Verify password
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // Update last login timestamp in database
        await user.updateLastLogin();

        // Return user details from database
        return res.json({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            token: generateToken(user.id),
            message: 'Login successful'
        });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ 
            message: 'Server error during login', 
            error: error.message 
        });
    }
};

const { Op } = require('sequelize');

exports.deleteUser = async (req, res) => {
    const { userId } = req.params;
    console.log(`Attempting to delete user ${userId}`);

    try {
        // Prevent admin from deleting themselves
        if (req.user.id === parseInt(userId)) {
            return res.status(400).json({ message: 'Cannot delete your own account' });
        }

        // Fetch user from database
        const user = await User.findByPk(userId, {
            attributes: [
                'id',
                'name',
                'email',
                'role',
                'department',
                'publicKey',
                'secretKey',
                'isActive',
                'lastLogin',
                'createdAt',
                'updatedAt'
            ]
        });

        if (!user) {
            console.log(`User ${userId} not found in database`);
            return res.status(404).json({ message: 'User not found in database' });
        }

        // Backup DB + archive deleted user details (SQLite only)
        if ((process.env.DB_DIALECT || 'sqlite') === 'sqlite') {
            const storageEnv = process.env.DB_STORAGE || 'database.sqlite';
            const dbPath = path.isAbsolute(storageEnv)
                ? storageEnv
                : path.join(__dirname, '..', storageEnv);
            const backupPath = backupSqliteDb(dbPath);
            if (backupPath) {
                console.log(`SQLite backup created at ${backupPath}`);
            }
            try {
                await archiveUser(user.get({ plain: true }), req.user?.id);
                console.log(`Archived deleted user ${userId} to archived.sqlite`);
            } catch (archiveErr) {
                console.error('Failed to archive deleted user:', archiveErr.message);
            }
        }

        console.log(`Deleting messages for user ${userId} from database`);
        // Cascade delete messages (sent and received) from database
        const deletedMessages = await Message.destroy({
            where: {
                [Op.or]: [
                    { sender_id: userId },
                    { receiver_id: userId }
                ]
            }
        });

        console.log(`Deleting user record ${userId} from database`);
        // Permanently delete user from database
        await user.destroy({ force: true });

        console.log(`User ${userId} and ${deletedMessages} messages deleted successfully from database`);
        return res.json({ 
            message: 'User and associated messages deleted successfully from database', 
            userId,
            messagesDeleted: deletedMessages
        });
    } catch (error) {
        console.error('Delete user error:', error);
        return res.status(500).json({ 
            message: 'Server error while deleting user', 
            error: error.message 
        });
    }
};

// Get all users (for admin, excluding current user)
exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.findAll({
            where: { id: { [Op.ne]: req.user.id } },
            attributes: ['id', 'name', 'email', 'role', 'department', 'isActive', 'lastLogin', 'createdAt'],
            order: [['createdAt', 'DESC']]
        });

        return res.json({
            count: users.length,
            users
        });
    } catch (error) {
        console.error('Get users error:', error);
        return res.status(500).json({ 
            message: 'Server error fetching users', 
            error: error.message 
        });
    }
};

// Get user profile
exports.getUserProfile = async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id, {
            attributes: { exclude: ['password', 'secretKey'] }
        });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        return res.json(user);
    } catch (error) {
        console.error('Get profile error:', error);
        return res.status(500).json({ 
            message: 'Server error fetching profile', 
            error: error.message 
        });
    }
};

// Update user profile
exports.updateUserProfile = async (req, res) => {
    const { name, department } = req.body;

    try {
        const user = await User.findByPk(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Update only allowed fields in database
        if (name) user.name = name.trim();
        if (department) user.department = department.trim();

        await user.save();

        return res.json({
            message: 'Profile updated successfully',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                department: user.department,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Update profile error:', error);
        return res.status(500).json({
            message: 'Server error updating profile',
            error: error.message
        });
    }
};

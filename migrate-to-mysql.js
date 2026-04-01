const { Sequelize } = require('sequelize');
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function migrateToMySQL() {
    // SQLite connection
    const sqliteDb = new Sequelize({
        dialect: 'sqlite',
        storage: './database.sqlite',
        logging: false,
    });

    // MySQL connection details (update these as needed)
    const mysqlConfig = {
        host: 'localhost',
        user: 'root',
        password: '1234', // Update with your MySQL password
        database: 'orgconnect',
        multipleStatements: true
    };

    try {
        console.log('🔄 Starting SQLite to MySQL migration...');

        // Connect to SQLite
        await sqliteDb.authenticate();
        console.log('✅ Connected to SQLite database');

        // Define models for SQLite
        const User = sqliteDb.define('User', {
            id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
            name: { type: Sequelize.STRING, allowNull: false },
            email: { type: Sequelize.STRING, allowNull: false, unique: true },
            password: { type: Sequelize.STRING, allowNull: false },
            role: { type: Sequelize.ENUM('admin', 'dept_head', 'user'), defaultValue: 'user' },
            department: { type: Sequelize.STRING, allowNull: true },
            publicKey: { type: Sequelize.TEXT, allowNull: true },
            secretKey: { type: Sequelize.TEXT, allowNull: true },
            isActive: { type: Sequelize.BOOLEAN, defaultValue: true },
            lastLogin: { type: Sequelize.DATE, allowNull: true }
        }, { timestamps: true, tableName: 'Users' });

        const Channel = sqliteDb.define('Channel', {
            channel_id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
            name: { type: Sequelize.STRING, allowNull: false, unique: true },
            department: { type: Sequelize.STRING, allowNull: false },
            created_by: { type: Sequelize.INTEGER, allowNull: false },
            isActive: { type: Sequelize.BOOLEAN, defaultValue: true }
        }, { timestamps: true, tableName: 'Channels' });

        const Message = sqliteDb.define('Message', {
            id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
            sender_id: { type: Sequelize.INTEGER, allowNull: false },
            receiver_id: { type: Sequelize.INTEGER, allowNull: true },
            channel_id: { type: Sequelize.INTEGER, allowNull: true },
            content: { type: Sequelize.TEXT, allowNull: true },
            encrypted: { type: Sequelize.BOOLEAN, defaultValue: true },
            attachment_url: { type: Sequelize.STRING, allowNull: true },
            type: { type: Sequelize.ENUM('text', 'file'), defaultValue: 'text' },
            timestamp: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
            isDeleted: { type: Sequelize.BOOLEAN, defaultValue: false }
        }, { timestamps: false, tableName: 'Messages' });

        // Fetch all data
        console.log('📊 Fetching data from SQLite...');
        const users = await User.findAll();
        const channels = await Channel.findAll();
        const messages = await Message.findAll();

        console.log(`📈 Found ${users.length} users, ${channels.length} channels, ${messages.length} messages`);

        // Connect to MySQL
        console.log('🔌 Connecting to MySQL...');
        const mysqlConnection = await mysql.createConnection(mysqlConfig);
        console.log('✅ Connected to MySQL database');

        // Create MySQL tables
        console.log('🏗️ Creating MySQL tables...');
        const createTablesSQL = `
            CREATE DATABASE IF NOT EXISTS orgconnect;
            USE orgconnect;

            CREATE TABLE IF NOT EXISTS Users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                role ENUM('admin', 'dept_head', 'user') DEFAULT 'user',
                department VARCHAR(255),
                public_key TEXT,
                secret_key TEXT,
                is_active BOOLEAN DEFAULT TRUE,
                last_login TIMESTAMP NULL,
                createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS Channels (
                channel_id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL UNIQUE,
                department VARCHAR(255) NOT NULL,
                created_by INT NOT NULL,
                is_active BOOLEAN DEFAULT TRUE,
                createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS Messages (
                id INT AUTO_INCREMENT PRIMARY KEY,
                sender_id INT NOT NULL,
                receiver_id INT,
                channel_id INT,
                content TEXT,
                encrypted BOOLEAN DEFAULT TRUE,
                attachment_url VARCHAR(255),
                type ENUM('text', 'file') DEFAULT 'text',
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                isDeleted BOOLEAN DEFAULT FALSE
            );
        `;

        await mysqlConnection.execute(createTablesSQL);
        console.log('✅ MySQL tables created');

        // Insert data
        console.log('📥 Migrating users...');
        for (const user of users) {
            const userData = user.toJSON();
            await mysqlConnection.execute(
                `INSERT INTO Users (id, name, email, password, role, department, public_key, secret_key, is_active, last_login, createdAt, updatedAt)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    userData.id,
                    userData.name,
                    userData.email,
                    userData.password,
                    userData.role,
                    userData.department,
                    userData.publicKey,
                    userData.secretKey,
                    userData.isActive,
                    userData.lastLogin,
                    userData.createdAt,
                    userData.updatedAt
                ]
            );
        }

        console.log('📥 Migrating channels...');
        for (const channel of channels) {
            const channelData = channel.toJSON();
            await mysqlConnection.execute(
                `INSERT INTO Channels (channel_id, name, department, created_by, is_active, createdAt, updatedAt)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    channelData.channel_id,
                    channelData.name,
                    channelData.department,
                    channelData.created_by,
                    channelData.isActive,
                    channelData.createdAt,
                    channelData.updatedAt
                ]
            );
        }

        console.log('📥 Migrating messages...');
        for (const message of messages) {
            const messageData = message.toJSON();
            await mysqlConnection.execute(
                `INSERT INTO Messages (id, sender_id, receiver_id, channel_id, content, encrypted, attachment_url, type, timestamp, isDeleted)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    messageData.id,
                    messageData.sender_id,
                    messageData.receiver_id,
                    messageData.channel_id,
                    messageData.content,
                    messageData.encrypted,
                    messageData.attachment_url,
                    messageData.type,
                    messageData.timestamp,
                    messageData.isDeleted
                ]
            );
        }

        // Close connections
        await mysqlConnection.end();
        await sqliteDb.close();

        console.log('🎉 Migration completed successfully!');
        console.log('📋 Summary:');
        console.log(`   - ${users.length} users migrated`);
        console.log(`   - ${channels.length} channels migrated`);
        console.log(`   - ${messages.length} messages migrated`);

    } catch (error) {
        console.error('❌ Migration failed:', error);
        process.exit(1);
    }
}

// Run migration
migrateToMySQL();

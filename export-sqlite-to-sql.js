const { Sequelize } = require('sequelize');
const fs = require('fs');
const path = require('path');

async function exportSQLiteToSQL() {
    // SQLite connection
    const sqliteDb = new Sequelize({
        dialect: 'sqlite',
        storage: './database.sqlite',
        logging: false,
    });

    try {
        console.log('🔄 Exporting SQLite data to SQL files...');

        // Connect to SQLite
        await sqliteDb.authenticate();
        console.log('✅ Connected to SQLite database');

        // Define models for SQLite (matching the actual database schema)
        const User = sqliteDb.define('User', {
            id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
            name: { type: Sequelize.STRING, allowNull: false },
            email: { type: Sequelize.STRING, allowNull: false, unique: true },
            password: { type: Sequelize.STRING, allowNull: false },
            role: { type: Sequelize.ENUM('admin', 'dept_head', 'user'), defaultValue: 'user' },
            department: { type: Sequelize.STRING, allowNull: true },
            public_key: { type: Sequelize.TEXT, allowNull: true, field: 'public_key' },
            secret_key: { type: Sequelize.TEXT, allowNull: true, field: 'secret_key' },
            is_active: { type: Sequelize.BOOLEAN, defaultValue: true, field: 'is_active' },
            last_login: { type: Sequelize.DATE, allowNull: true, field: 'last_login' }
        }, { timestamps: true, tableName: 'Users' });

        const Channel = sqliteDb.define('Channel', {
            channel_id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
            name: { type: Sequelize.STRING, allowNull: false, unique: true },
            department: { type: Sequelize.STRING, allowNull: false },
            created_by: { type: Sequelize.INTEGER, allowNull: false },
            is_active: { type: Sequelize.BOOLEAN, defaultValue: true, field: 'is_active' }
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

        // Create SQL export directory
        const exportDir = path.join(__dirname, 'mysql-migration');
        if (!fs.existsSync(exportDir)) {
            fs.mkdirSync(exportDir);
        }

        // Generate MySQL schema SQL
        const schemaSQL = `
-- MySQL Schema for SPSConnect
-- Generated from SQLite database export

CREATE DATABASE IF NOT EXISTS orgconnect;
USE orgconnect;

-- Drop tables if they exist (for clean migration)
DROP TABLE IF EXISTS Messages;
DROP TABLE IF EXISTS Channels;
DROP TABLE IF EXISTS Users;

-- Users table
CREATE TABLE Users (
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

-- Channels table
CREATE TABLE Channels (
    channel_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    department VARCHAR(255) NOT NULL,
    created_by INT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Messages table
CREATE TABLE Messages (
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

-- Add foreign key constraints
ALTER TABLE Channels ADD CONSTRAINT fk_channels_created_by FOREIGN KEY (created_by) REFERENCES Users(id);
ALTER TABLE Messages ADD CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES Users(id);
ALTER TABLE Messages ADD CONSTRAINT fk_messages_receiver FOREIGN KEY (receiver_id) REFERENCES Users(id);
ALTER TABLE Messages ADD CONSTRAINT fk_messages_channel FOREIGN KEY (channel_id) REFERENCES Channels(channel_id);
`;

        // Generate data insert SQL
        let dataSQL = '\n-- Insert Users\n';

        for (const user of users) {
            const userData = user.toJSON();
            const escapedName = userData.name.replace(/'/g, "''");
            const escapedPassword = userData.password.replace(/'/g, "''");
            const escapedDepartment = userData.department ? `'${userData.department.replace(/'/g, "''")}'` : 'NULL';
            const escapedPublicKey = userData.publicKey ? `'${userData.publicKey.replace(/'/g, "''")}'` : 'NULL';
            const escapedSecretKey = userData.secretKey ? `'${userData.secretKey.replace(/'/g, "''")}'` : 'NULL';
            const lastLogin = userData.lastLogin ? `'${userData.lastLogin.toISOString()}'` : 'NULL';

            dataSQL += `INSERT INTO Users (id, name, email, password, role, department, public_key, secret_key, is_active, last_login, createdAt, updatedAt) VALUES `;
            dataSQL += `(${userData.id}, '${escapedName}', '${userData.email}', '${escapedPassword}', '${userData.role}', ${escapedDepartment}, ${escapedPublicKey}, ${escapedSecretKey}, ${userData.isActive}, ${lastLogin}, '${userData.createdAt.toISOString()}', '${userData.updatedAt.toISOString()}');\n`;
        }

        dataSQL += '\n-- Insert Channels\n';

        for (const channel of channels) {
            const channelData = channel.toJSON();
            const escapedName = channelData.name.replace(/'/g, "''");
            const escapedDepartment = channelData.department ? `'${channelData.department.replace(/'/g, "''")}'` : 'NULL';

            dataSQL += `INSERT INTO Channels (channel_id, name, department, created_by, is_active, createdAt, updatedAt) VALUES `;
            dataSQL += `(${channelData.channel_id}, '${escapedName}', ${escapedDepartment}, ${channelData.created_by}, ${channelData.isActive}, '${channelData.createdAt.toISOString()}', '${channelData.updatedAt.toISOString()}');\n`;
        }

        dataSQL += '\n-- Insert Messages\n';

        for (const message of messages) {
            const messageData = message.toJSON();
            const escapedContent = messageData.content ? `'${messageData.content.replace(/'/g, "''")}'` : 'NULL';
            const escapedAttachmentUrl = messageData.attachment_url ? `'${messageData.attachment_url.replace(/'/g, "''")}'` : 'NULL';
            const receiverId = messageData.receiver_id || 'NULL';
            const channelId = messageData.channel_id || 'NULL';

            dataSQL += `INSERT INTO Messages (id, sender_id, receiver_id, channel_id, content, encrypted, attachment_url, type, timestamp, isDeleted) VALUES `;
            dataSQL += `(${messageData.id}, ${messageData.sender_id}, ${receiverId}, ${channelId}, ${escapedContent}, ${messageData.encrypted}, ${escapedAttachmentUrl}, '${messageData.type}', '${messageData.timestamp.toISOString()}', ${messageData.isDeleted});\n`;
        }

        // Write SQL files
        fs.writeFileSync(path.join(exportDir, '01_schema.sql'), schemaSQL);
        fs.writeFileSync(path.join(exportDir, '02_data.sql'), dataSQL);

        // Create README for migration
        const readme = `# MySQL Migration Guide

This directory contains SQL files to migrate your SQLite database to MySQL.

## Prerequisites

1. **Install MySQL Server** on your system
2. **Create MySQL user** with privileges to create databases
3. **Update .env file** with your MySQL credentials

## Migration Steps

### 1. Install MySQL (if not already installed)

**Windows:**
- Download MySQL Installer from https://dev.mysql.com/downloads/installer/
- Run installer and follow setup wizard
- Set root password to '1234' (or update .env accordingly)

**Alternative - Using XAMPP:**
- Download XAMPP from https://www.apachefriends.org/
- Install and start MySQL service
- Default credentials: root / (empty password)

### 2. Update Environment Variables

Edit your \`backend/.env\` file:

\`\`\`env
DB_DIALECT=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=your_mysql_password
DB_NAME=orgconnect
\`\`\`

### 3. Run Migration Scripts

Execute the SQL files in order:

\`\`\`bash
mysql -u root -p < 01_schema.sql
mysql -u root -p < 02_data.sql
\`\`\`

Or use MySQL Workbench to execute the files.

### 4. Test the Application

\`\`\`bash
cd backend
npm start
\`\`\`

## Troubleshooting

- **Connection refused**: Make sure MySQL service is running
- **Access denied**: Check username/password in .env
- **Port conflict**: Change DB_PORT if 3306 is in use
- **Import errors**: Check MySQL error logs

## Rollback

To rollback to SQLite, change DB_DIALECT back to 'sqlite' in .env file.
`;

        fs.writeFileSync(path.join(exportDir, 'README.md'), readme);

        await sqliteDb.close();

        console.log('🎉 Export completed successfully!');
        console.log('📁 Files created in mysql-migration/ directory:');
        console.log('   - 01_schema.sql (database structure)');
        console.log('   - 02_data.sql (your data)');
        console.log('   - README.md (migration instructions)');

    } catch (error) {
        console.error('❌ Export failed:', error);
        process.exit(1);
    }
}

// Run export
exportSQLiteToSQL();
